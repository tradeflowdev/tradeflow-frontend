import { ApiError } from "./identityApi.js";

export type ExchangeBalance = {
  currency: string; balance: string; locked: string; avg_buy_price: string;
  avg_buy_price_modified: boolean; unit_currency: string;
};
export type BalanceSnapshot = { fetched_at: string; balances: ExchangeBalance[] };
export class AssetApiError extends ApiError {
  constructor(status: number, public code: string, message: string) { super(status, message); }
}

const amount = /^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
const record = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

// 잔고는 문자열로 받아 표시까지 유지합니다. Number 변환으로 금액 정밀도를 잃지 않습니다.
export function parseSnapshot(value: unknown): BalanceSnapshot {
  if (!record(value) || typeof value.fetched_at !== "string" || Number.isNaN(Date.parse(value.fetched_at)) || !Array.isArray(value.balances)) throw new ApiError(0, "잔고 응답을 확인하지 못했습니다.");
  const balances = value.balances.map((item: unknown) => {
    if (!record(item) || typeof item.currency !== "string" || !item.currency || typeof item.unit_currency !== "string" || !item.unit_currency ||
      typeof item.avg_buy_price_modified !== "boolean" || ![item.balance, item.locked, item.avg_buy_price].every(v => typeof v === "string" && amount.test(v))) throw new ApiError(0, "잔고 응답을 확인하지 못했습니다.");
    return { currency: item.currency, unit_currency: item.unit_currency, balance: item.balance as string,
      locked: item.locked as string, avg_buy_price: item.avg_buy_price as string, avg_buy_price_modified: item.avg_buy_price_modified };
  });
  if (new Set(balances.map(item => item.currency)).size !== balances.length) throw new ApiError(0, "잔고 응답을 확인하지 못했습니다.");
  return { fetched_at: value.fetched_at, balances };
}

// 지수 표기만 문자열 위치 이동으로 풀고 천 단위 구분을 추가합니다. 금액 연산은 하지 않습니다.
export function displayAmount(value: string): string {
  if (!amount.test(value)) return "확인 필요";
  const [coefficient, exponent = "0"] = value.toLowerCase().split("e");
  const shift = Number(exponent);
  if (!Number.isSafeInteger(shift) || Math.abs(shift) > 1000) return value;
  const [whole, fraction = ""] = coefficient.split(".");
  const digits = whole + fraction;
  const position = whole.length + shift;
  let expanded = position <= 0 ? `0.${"0".repeat(-position)}${digits}` : position >= digits.length ? digits + "0".repeat(position - digits.length) : `${digits.slice(0, position)}.${digits.slice(position)}`;
  expanded = expanded.replace(/^0+(?=\d)/, "");
  const [integer, decimals = ""] = expanded.split(".");
  const tail = decimals.replace(/0+$/, "");
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (tail ? `.${tail}` : "");
}

export const assetApi = {
  balances: async (token: string): Promise<BalanceSnapshot> => {
    let response: Response;
    try {
      response = await fetch("/assets/live/balances", {
        headers: { Authorization: `Bearer ${token}` }, credentials: "omit", cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
    } catch { throw new ApiError(0, "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요."); }
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const code = record(body) && record(body.error) && typeof body.error.code === "string" ? body.error.code : "balance_unavailable";
      const message = code === "upbit_not_connected" ? "설정에서 Upbit API Key를 등록해 주세요." : code === "upbit_connection_error" ? "Upbit API Key와 권한·허용 IP 설정을 확인해 주세요." : response.status === 401 ? "로그인이 필요합니다." : "잔고를 조회하지 못했습니다. 잠시 후 다시 시도해 주세요.";
      throw new AssetApiError(response.status, code, message);
    }
    return parseSnapshot(body);
  },
};
