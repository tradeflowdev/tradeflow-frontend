import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { AuthSession } from "../src/lib/authSession.js";
import { ApiError } from "../src/lib/identityApi.js";
import type { TokenResponse } from "../src/lib/identityApi.js";

const user = { id: 42, username: "testuser", nickname: "테스트회원", created_at: "2026-12-01T00:00:00Z" };
const pair: TokenResponse = { user_id: 42, access_token: "test-access", expires_in: 900, token_type: "bearer" };
function context() {
  const api = {
    login: mock.fn(async () => pair), refresh: mock.fn(async () => pair),
    logout: mock.fn(async () => {}), me: mock.fn(async () => user),
  };
  return { api, session: new AuthSession(api) };
}
const input = { username: "testuser", password: "TestPassword123!" };

// StrictMode가 두 번 실행돼도 같은 쿠키를 중복 교체하지 않는지 확인합니다.
test("restore shares one refresh request", async t => {
  const { api, session } = context(); t.after(() => session.dispose());
  await Promise.all([session.restore(), session.restore()]);
  assert.equal(api.refresh.mock.callCount(), 1);
  assert.equal(api.me.mock.callCount(), 1);
  assert.equal(session.getSnapshot().user?.id, 42);
  assert.equal(session.getSnapshot().restoring, false);
  assert.equal("access_token" in session.getSnapshot(), false);
});

test("missing refresh cookie produces guest state without an error", async t => {
  const { api, session } = context(); t.after(() => session.dispose());
  api.refresh.mock.mockImplementation(async () => { throw new ApiError(401, "expired"); });
  await session.restore();
  assert.equal(session.getSnapshot().user, null);
  assert.equal(session.getSnapshot().error, null);
  assert.equal(session.getSnapshot().restoring, false);
});

test("concurrent refresh calls share token rotation", async t => {
  const { api, session } = context(); t.after(() => session.dispose());
  await session.login(input);
  await Promise.all([session.refreshSession(), session.refreshSession()]);
  assert.equal(api.refresh.mock.callCount(), 1);
  assert.equal(session.getSnapshot().user?.id, 42);
});

// 로그아웃 전에 시작한 갱신 응답이 로그인 상태를 되살리지 않는지 확인합니다.
test("logout waits for rotation and ignores its late result", async t => {
  const { api, session } = context(); t.after(() => session.dispose());
  await session.login(input);
  let finish!: (pair: TokenResponse) => void;
  api.refresh.mock.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  const refreshing = session.refreshSession().catch(() => {});
  await setImmediate();
  const logout = session.logout();
  assert.equal(api.logout.mock.callCount(), 0);
  finish({ ...pair, access_token: "late-access" });
  await Promise.all([refreshing, logout]);
  assert.equal(api.logout.mock.callCount(), 1);
  assert.equal(api.me.mock.callCount(), 1);
  assert.equal(session.getSnapshot().user, null);
  assert.equal(session.getSnapshot().busy, false);
});

test("failed logout remains visible and can be retried", async t => {
  const { api, session } = context(); t.after(() => session.dispose());
  await session.login(input);
  api.logout.mock.mockImplementationOnce(async () => { throw new ApiError(503, "unavailable"); });
  await assert.rejects(session.logout());
  assert.equal(session.getSnapshot().user?.id, 42);
  assert.match(session.getSnapshot().error!, /로그아웃/);
  await session.logout();
  assert.equal(session.getSnapshot().user, null);
  assert.equal(session.getSnapshot().error, null);
});

test("expired refresh clears the displayed user", async t => {
  const { api, session } = context(); t.after(() => session.dispose());
  await session.login(input);
  api.refresh.mock.mockImplementation(async () => { throw new ApiError(401, "expired"); });
  await assert.rejects(session.refreshSession());
  assert.equal(session.getSnapshot().user, null);
});

test("network failure offers retry instead of pretending logout succeeded", async t => {
  const { api, session } = context(); t.after(() => session.dispose());
  api.refresh.mock.mockImplementation(async () => { throw new ApiError(0, "network"); });
  await session.restore();
  assert.match(session.getSnapshot().error!, /다시 확인/);
  api.refresh.mock.mockImplementation(async () => pair);
  await session.refreshSession();
  assert.equal(session.getSnapshot().user?.id, 42);
  assert.equal(session.getSnapshot().error, null);
});

test("access token is refreshed before expiry", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { api, session } = context(); t.after(() => session.dispose());
  api.login.mock.mockImplementation(async () => ({ ...pair, expires_in: 60 }));
  await session.login(input);
  t.mock.timers.tick(30000); await setImmediate();
  assert.equal(api.refresh.mock.callCount(), 1);
});

// 보호된 API가 로그인 만료일 때만 한 번 갱신하고, 로그아웃 후 늦은 결과는 사용하지 않습니다.
test("protected requests refresh once for 401 and do not retry exchange errors", async t => {
  const { api, session } = context(); t.after(() => session.dispose());
  await session.login(input);
  let attempts = 0;
  assert.equal(await session.withAccessToken(async token => {
    assert.equal(token, "test-access");
    if (++attempts === 1) throw new ApiError(401, "expired");
    return "ok";
  }), "ok");
  assert.equal(api.refresh.mock.callCount(), 1);
  let rejectedAttempts = 0;
  await assert.rejects(session.withAccessToken(async () => { ++rejectedAttempts; throw new ApiError(422, "Upbit 인증 실패"); }));
  assert.equal(rejectedAttempts, 1);
});

test("protected response is discarded after logout", async t => {
  const { session } = context(); t.after(() => session.dispose());
  await session.login(input);
  let finish!: (value: string) => void;
  const result = session.withAccessToken(() => new Promise<string>(resolve => { finish = resolve; }));
  await session.logout();
  finish("late-status");
  await assert.rejects(result);
});
