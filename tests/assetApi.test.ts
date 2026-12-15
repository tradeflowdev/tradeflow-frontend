import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { assetApi, AssetApiError, displayAmount, parseSnapshot } from "../src/lib/assetApi.js";
import { ApiError } from "../src/lib/identityApi.js";

const snapshot = { fetched_at: "2026-12-15T05:00:00Z", balances: [{ currency: "BTC", balance: "0.1234567890123456789012345", locked: "0E-8", avg_buy_price: "123456789.123456789", avg_buy_price_modified: false, unit_currency: "KRW" }] };

test("balance request uses user JWT without cookies or internal service token", async t => {
  const fetcher = mock.fn(async (_url: string | URL | Request, _options?: RequestInit) => Response.json(snapshot));
  t.mock.method(globalThis, "fetch", fetcher);
  const result = await assetApi.balances("test-user-access");
  const [url, options] = fetcher.mock.calls[0].arguments;
  assert.equal(url, "/assets/live/balances");
  assert.equal(options?.credentials, "omit");
  assert.equal(options?.cache, "no-store");
  assert.deepEqual(options?.headers, { Authorization: "Bearer test-user-access" });
  assert.equal(result.balances[0].balance, snapshot.balances[0].balance);
});

test("amount formatting preserves all digits without Number conversion", () => {
  assert.equal(displayAmount("1234567890123456789012345.123456789"), "1,234,567,890,123,456,789,012,345.123456789");
  assert.equal(displayAmount("0.1234567890123456789012345"), "0.1234567890123456789012345");
  assert.equal(displayAmount("0E-8"), "0");
  assert.equal(displayAmount("1.234E-8"), "0.00000001234");
});

test("malformed amounts and duplicate rows are rejected instead of shown as zero", () => {
  for (const body of [{ ...snapshot, balances: [{ ...snapshot.balances[0], balance: 0.1 }] }, { ...snapshot, balances: snapshot.balances.concat(snapshot.balances) }, { ...snapshot, fetched_at: "invalid" }]) {
    assert.throws(() => parseSnapshot(body), ApiError);
  }
});

test("connection errors retain 422 and cannot trigger login refresh", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ error: { code: "upbit_connection_error", message: "private-marker" } }, { status: 422 }));
  await assert.rejects(assetApi.balances("test-token"), (e: unknown) => e instanceof AssetApiError && e.status === 422 && !e.message.includes("private-marker"));
});

test("expired login remains 401 for the existing auth session refresh", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ detail: "expired" }, { status: 401 }));
  await assert.rejects(assetApi.balances("test-token"), (e: unknown) => e instanceof ApiError && e.status === 401);
});

test("network failure never returns a fake empty account", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new TypeError("private-marker"); });
  await assert.rejects(assetApi.balances("test-token"), (e: unknown) => e instanceof ApiError && e.status === 0 && !e.message.includes("private-marker"));
});
