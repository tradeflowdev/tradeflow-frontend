export type User = { id: number; username: string; nickname: string; created_at: string };
export type LoginInput = { username: string; password: string };
export type SignupInput = LoginInput & { nickname: string };
export type TokenResponse = { access_token: string; expires_in: number; user_id: number; token_type: "bearer" };
export type UpbitStatus = { connected: boolean; verified_at: string | null; disconnect_allowed: boolean; disconnect_reason: string | null };
export type UpbitKeyInput = { access_key: string; secret_key: string };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// Identity 요청을 한곳에서 처리합니다. 쿠키는 브라우저에 맡기고 응답·비밀번호를 로그에 남기지 않습니다.
async function request<T>(path: string, options: RequestInit = {}, timeoutMs = 10000): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/auth/${path}`, {
      ...options, credentials: "include", cache: "no-store", signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new ApiError(0, "서버에 연결하지 못했습니다. 잠시 후 다시 시도해주세요.");
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status,
      typeof body?.detail === "string" ? body.detail :
        response.status === 422 ? "입력 내용을 확인해주세요." : "요청을 처리하지 못했습니다. 다시 시도해주세요.");
  }
  if (!body) throw new ApiError(0, "서버 응답을 확인하지 못했습니다. 다시 시도해주세요.");
  return body as T;
}

// 쿠키를 사용하는 갱신·로그아웃에는 CSRF 검증용 헤더를 함께 보냅니다.
export const identityApi = {
  signup: (input: SignupInput) => request<User>("signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) }),
  login: (input: LoginInput) => request<TokenResponse>("login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) }),
  refresh: () => request<TokenResponse>("refresh", { method: "POST", headers: { "X-CSRF-Protection": "1" } }),
  logout: () => request<void>("logout", { method: "POST", headers: { "X-CSRF-Protection": "1" } }),
  me: (token: string) => request<User>("me", { headers: { Authorization: `Bearer ${token}` } }),
  upbitStatus: (token: string) => request<UpbitStatus>("upbit", { headers: { Authorization: `Bearer ${token}` } }),
  // 세 번의 외부 조회를 기다리므로 기본 요청보다 긴 제한을 사용합니다. 실패한 등록을 자동 재전송하지 않습니다.
  registerUpbit: (token: string, input: UpbitKeyInput) => request<UpbitStatus>("upbit/register", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-CSRF-Protection": "1" }, body: JSON.stringify(input),
  }, 30000),
  disconnectUpbit: (token: string) => request<void>("upbit/disconnect", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "X-CSRF-Protection": "1" },
  }),
};
