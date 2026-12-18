import assert from "node:assert/strict";
import { test } from "node:test";
import { signalApi, parseCatalog, parseEvaluation, parseMarkets, defaultParameters } from "../src/lib/signalApi.js";
import { ApiError } from "../src/lib/identityApi.js";

const catalog = {
  maximum_required_candles: 537,
  strategies: [
    { kind: "sma", parameters: { short: { choices: [10, 20], default: 10 }, long: { choices: [50, 60], default: 60 } }, default_required_candles: 61 },
    { kind: "rsi", parameters: { period: { choices: [14], default: 14 }, oversold: { choices: [30], default: 30 }, overbought: { choices: [70], default: 70 } }, default_required_candles: 265 },
    { kind: "macd", parameters: { short: { choices: [12], default: 12 }, long: { choices: [26], default: 26 }, signal: { choices: [9], default: 9 } }, default_required_candles: 358 },
    { kind: "donchian", parameters: { period: { choices: [20], default: 20 } }, default_required_candles: 22 },
    { kind: "bollinger", parameters: { period: { choices: [20], default: 20 }, multiplier: { choices: [1.5, 2], default: 2 } }, default_required_candles: 21 },
  ],
};
const deferred = { purpose: "signal_evaluation_only", emits_events: false, trend_filter_applied: false,
  status: "deferred", reason: "insufficient_history", signal: null, required_candles: 537, available_candles: 200 };
const ready = { ...deferred, status: "ready", signal: "buy", reason: null, required_candles: 51, available_candles: 51,
  opened_at: "2026-12-18T00:00:00Z", synthetic_count: 2,
  previous: { short: "-0.12345678901234567890123456789", long: "0" }, current: { short: "1.00000000000000000000001", long: "0" } };

test("dropdown defaults and choices come from the server rather than frontend constants", () => {
  const parsed = parseCatalog(catalog);
  assert.deepEqual(defaultParameters(parsed.strategies[0]), { short: 10, long: 60 });
  assert.deepEqual(parsed.strategies[4].parameters.multiplier.choices, [1.5, 2]);
  assert.equal(parsed.maximumRequired, 537);
});

test("missing choices, invalid defaults and duplicate strategies fail closed", () => {
  const invalid = structuredClone(catalog);
  invalid.strategies[0].parameters.short!.default = 999;
  for (const body of [invalid, { ...catalog, strategies: catalog.strategies.slice(1) },
    { ...catalog, strategies: [catalog.strategies[0], ...catalog.strategies.slice(0, 4)] }]) {
    assert.throws(() => parseCatalog(body), ApiError);
  }
});

test("deferred data never becomes hold or a trade signal", () => {
  assert.deepEqual(parseEvaluation(deferred), { status: "deferred", signal: null, reason: "insufficient_history", required: 537, available: 200 });
  for (const body of [{ ...deferred, signal: "hold" }, { ...ready, emits_events: true },
    { ...ready, available_candles: 10 }, { ...ready, current: { short: "NaN", long: "0" } }]) {
    assert.throws(() => parseEvaluation(body), ApiError);
  }
});

test("indicator decimal strings keep signs and precision", () => {
  const value = parseEvaluation(ready);
  assert.equal(value.previous?.short, ready.previous.short);
  assert.equal(value.current?.short, ready.current.short);
  assert.equal(value.signal, "buy");
});

test("market options are server KRW markets and omit delisted symbols", () => {
  const result = parseMarkets({ is_current: true, markets: [
    { code: "KRW-XRP", korean_name: "리플", listed: true },
    { code: "KRW-OLD", korean_name: "종료", listed: false },
  ] });
  assert.deepEqual(result.items, [{ code: "KRW-XRP", name: "리플" }]);
});

test("evaluation only calls the public API without cookies or service/user credentials", async t => {
  let captured: RequestInit | undefined;
  t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    assert.equal(url, "/signals/evaluate"); captured = options; return Response.json(ready);
  });
  const input = { market: "KRW-BTC", frame: "15m" as const, strategy: { kind: "sma" as const, short: 20, long: 50 } };
  assert.equal((await signalApi.evaluate(input, new AbortController().signal)).signal, "buy");
  assert.equal(captured?.credentials, "omit"); assert.equal(captured?.cache, "no-store");
  assert.equal(captured?.method, "POST"); assert.deepEqual(captured?.headers, { "Content-Type": "application/json" });
  assert.deepEqual(JSON.parse(captured!.body as string), input);
});

test("HTTP and cancellation failures do not return old signals or expose backend errors", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ detail: "private-marker" }, { status: 503 }));
  await assert.rejects(signalApi.catalog(new AbortController().signal), (e: unknown) => e instanceof ApiError && !e.message.includes("private-marker"));
  const controller = new AbortController(); controller.abort();
  t.mock.method(globalThis, "fetch", async () => { throw new DOMException("private-marker", "AbortError"); });
  await assert.rejects(signalApi.markets(controller.signal), (e: unknown) => e instanceof DOMException && e.name === "AbortError");
});
