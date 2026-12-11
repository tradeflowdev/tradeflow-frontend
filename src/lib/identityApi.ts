export type User = { id: number; username: string; nickname: string; created_at: string };
export type LoginInput = { username: string; password: string };
export type SignupInput = LoginInput & { nickname: string };
export type TokenResponse = { access_token: string; expires_in: number; user_id: number; token_type: "bearer" };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// Identity 요청을 한곳에서 처리합니다. 쿠키는 브라우저에 맡기고 응답·비밀번호를 로그에 남기지 않습니다.
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/auth/${path}`, {
      ...options, credentials: "include", cache: "no-store", signal: AbortSignal.timeout(10000),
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
};
