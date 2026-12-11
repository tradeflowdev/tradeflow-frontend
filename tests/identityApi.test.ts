import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { ApiError, identityApi } from "../src/lib/identityApi.js";

test("refresh includes credentials and CSRF header", async t => {
  const fetcher = mock.fn(async (_url: string | URL | Request, _options?: RequestInit) => Response.json({ access_token: "test-token" }));
  t.mock.method(globalThis, "fetch", fetcher);
  await identityApi.refresh();
  const [url, options] = fetcher.mock.calls[0].arguments;
  assert.equal(url, "/auth/refresh");
  assert.equal(options?.credentials, "include");
  assert.equal(options?.cache, "no-store");
  assert.equal((options?.headers as Record<string, string>)["X-CSRF-Protection"], "1");
});

test("profile uses the access token header", async t => {
  const fetcher = mock.fn(async (_url: string | URL | Request, _options?: RequestInit) => Response.json({ id: 42 }));
  t.mock.method(globalThis, "fetch", fetcher);
  await identityApi.me("test-access");
  const [url, options] = fetcher.mock.calls[0].arguments;
  assert.equal(url, "/auth/me");
  assert.equal((options?.headers as Record<string, string>).Authorization, "Bearer test-access");
});

test("logout accepts an empty 204 response", async t => {
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 204 }));
  assert.equal(await identityApi.logout(), undefined);
});

test("duplicate account preserves server error for display", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ detail: "이미 사용 중인 아이디입니다." }, { status: 409 }));
  await assert.rejects(identityApi.signup({ username: "testuser", nickname: "테스트", password: "TestPassword123!" }), (error: unknown) => error instanceof ApiError && error.status === 409 && error.message.includes("아이디"));
});

test("network failure is a readable error", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new TypeError("fetch failed"); });
  await assert.rejects(identityApi.refresh(), (error: unknown) => error instanceof ApiError && error.status === 0 && error.message.includes("연결"));
});
