import { ApiError } from "./identityApi.js";

export const strategyKinds = ["sma", "rsi", "macd", "donchian", "bollinger"] as const;
export type StrategyKind = typeof strategyKinds[number];
export type Frame = "15m" | "1h" | "4h" | "1d";
export type Parameter = { choices: number[]; default: number };
export type StrategyOption = { kind: StrategyKind; parameters: Record<string, Parameter>; defaultRequired: number };
export type Catalog = { strategies: StrategyOption[]; maximumRequired: number };
export type Markets = { current: boolean; items: { code: string; name: string }[] };
export type EvaluationInput = { market: string; frame: Frame; strategy: { kind: StrategyKind } & Record<string, string | number> };
export type Evaluation = {
  status: "ready" | "deferred"; signal: "buy" | "sell" | "hold" | null; reason: string | null;
  required: number; available: number; openedAt?: string;
  previous?: Record<string, string>; current?: Record<string, string>; syntheticCount?: number;
};
const record = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const positiveInt = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const amount = /^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
const invalid = () => new ApiError(0, "전략 응답을 확인하지 못했습니다. 다시 시도해 주세요.");
const parameterNames: Record<StrategyKind, string[]> = {
  sma: ["short", "long"], rsi: ["period", "oversold", "overbought"],
  macd: ["short", "long", "signal"], donchian: ["period"], bollinger: ["period", "multiplier"],
};

// 선택 값/기본값은 서버가 소유하며 화면에 숫자 선택지를 다시 복사하지 않습니다.
export function parseCatalog(value: unknown): Catalog {
  if (!record(value) || !positiveInt(value.maximum_required_candles) || !Array.isArray(value.strategies)) throw invalid();
  const strategies = value.strategies.map((item: unknown): StrategyOption => {
    if (!record(item) || !strategyKinds.includes(item.kind as StrategyKind) || !record(item.parameters) || !positiveInt(item.default_required_candles)) throw invalid();
    const kind = item.kind as StrategyKind;
    const parameters: Record<string, Parameter> = {};
    if (Object.keys(item.parameters).length !== parameterNames[kind].length) throw invalid();
    for (const name of parameterNames[kind]) {
      const p = item.parameters[name];
      if (!record(p) || !Array.isArray(p.choices) || !p.choices.length || p.choices.length > 100 ||
          !p.choices.every(v => typeof v === "number" && Number.isFinite(v)) ||
          typeof p.default !== "number" || !p.choices.includes(p.default) || new Set(p.choices).size !== p.choices.length) throw invalid();
      parameters[name] = { choices: p.choices as number[], default: p.default };
    }
    return { kind, parameters, defaultRequired: item.default_required_candles };
  });
  if (strategies.length !== strategyKinds.length || new Set(strategies.map(s => s.kind)).size !== strategyKinds.length) throw invalid();
  return { strategies, maximumRequired: value.maximum_required_candles };
}

export function defaultParameters(strategy: StrategyOption): Record<string, number> {
  return Object.fromEntries(Object.entries(strategy.parameters).map(([name, item]) => [name, item.default]));
}

export function parseMarkets(value: unknown): Markets {
  if (!record(value) || typeof value.is_current !== "boolean" || !Array.isArray(value.markets)) throw invalid();
  const items = value.markets.flatMap((item: unknown) => {
    if (!record(item) || typeof item.code !== "string" || !/^KRW-[A-Z0-9]{1,20}$/.test(item.code) ||
        typeof item.korean_name !== "string" || typeof item.listed !== "boolean") throw invalid();
    return item.listed ? [{ code: item.code, name: item.korean_name }] : [];
  });
  if (new Set(items.map(i => i.code)).size !== items.length) throw invalid();
  return { current: value.is_current, items };
}

export function parseEvaluation(value: unknown): Evaluation {
  if (!record(value) || value.purpose !== "signal_evaluation_only" || value.emits_events !== false ||
      value.trend_filter_applied !== false || !positiveInt(value.required_candles) ||
      typeof value.available_candles !== "number" || !Number.isSafeInteger(value.available_candles) || value.available_candles < 0) throw invalid();
  const base = { required: value.required_candles, available: value.available_candles };
  if (value.status === "deferred" && value.signal === null && typeof value.reason === "string") {
    return { ...base, status: "deferred", signal: null, reason: value.reason };
  }
  if (value.status !== "ready" || !["buy", "sell", "hold"].includes(value.signal as string) || value.reason !== null ||
      typeof value.opened_at !== "string" || Number.isNaN(Date.parse(value.opened_at)) ||
      !record(value.previous) || !record(value.current) || !Object.keys(value.current).length ||
      ![...Object.values(value.previous), ...Object.values(value.current)].every(v => typeof v === "string" && amount.test(v)) ||
      Object.keys(value.previous).sort().join() !== Object.keys(value.current).sort().join() ||
      typeof value.synthetic_count !== "number" || !Number.isSafeInteger(value.synthetic_count) || value.synthetic_count < 0 ||
      value.synthetic_count > value.available_candles || value.available_candles < value.required_candles) throw invalid();
  return { ...base, status: "ready", signal: value.signal as "buy" | "sell" | "hold", reason: null,
    openedAt: value.opened_at, previous: value.previous as Record<string, string>,
    current: value.current as Record<string, string>, syntheticCount: value.synthetic_count };
}

// 공개 평가 경로에는 사용자/내부 서비스 토큰이나 쿠키를 보내지 않습니다.
async function request(path: string, signal: AbortSignal, input?: EvaluationInput): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, { method: input ? "POST" : "GET", credentials: "omit", cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
      ...(input ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) } : {}) });
  } catch {
    if (signal.aborted) throw new DOMException("취소된 요청입니다.", "AbortError");
    throw new ApiError(0, "전략 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  if (!response.ok) throw new ApiError(response.status, response.status === 422 ? "선택한 설정을 확인해 주세요." : "전략 데이터를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  try { return await response.json(); } catch { throw invalid(); }
}

export const signalApi = {
  catalog: async (signal: AbortSignal) => parseCatalog(await request("/signals/catalog", signal)),
  markets: async (signal: AbortSignal) => parseMarkets(await request("/market-data/markets", signal)),
  evaluate: async (input: EvaluationInput, signal: AbortSignal) => parseEvaluation(await request("/signals/evaluate", signal, input)),
};
