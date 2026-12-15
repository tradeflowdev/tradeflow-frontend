import { ApiError, identityApi } from "./identityApi.js";
import type { LoginInput, TokenResponse, User } from "./identityApi.js";

export type AuthState = { user: User | null; restoring: boolean; busy: boolean; error: string | null };
type IdentityApi = Pick<typeof identityApi, "login" | "refresh" | "logout" | "me">;
class CancelledSession extends Error {}

// 로그인 상태와 Access Token을 메모리에만 보관합니다. Refresh Token 원문은 읽지 않습니다.
export class AuthSession {
  private state: AuthState = { user: null, restoring: true, busy: false, error: null };
  private listeners = new Set<() => void>();
  private token: string | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private version = 0;
  private restorePromise: Promise<void> | undefined;
  private refreshPromise: Promise<string> | undefined;
  private mutations: Promise<unknown> = Promise.resolve();

  constructor(private api: IdentityApi = identityApi) {}
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private publish(change: Partial<AuthState>) {
    this.state = { ...this.state, ...change };
    this.listeners.forEach(listener => listener());
  }
  private clearToken() { this.token = null; clearTimeout(this.timer); }
  private check(version: number) { if (version !== this.version) throw new CancelledSession(); }

  // 토큰을 화면 상태·저장소에 노출하지 않고 로그인한 사용자의 API 요청에만 전달합니다.
  withAccessToken = async <T>(work: (token: string) => Promise<T>): Promise<T> => {
    const version = this.version;
    if (!this.state.user || this.state.busy) throw new ApiError(401, "로그인이 필요합니다.");
    try {
      const token = this.token ?? await this.refreshAccess();
      this.check(version);
      let result: T;
      try { result = await work(token); }
      catch (error) {
        this.check(version);
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
        // 인증 실패 401만 한 번 갱신합니다. Upbit 키 오류나 네트워크 실패는 재전송하지 않습니다.
        const replacement = await this.refreshAccess();
        this.check(version);
        result = await work(replacement);
      }
      this.check(version);
      return result;
    } catch (error) {
      if (version === this.version && error instanceof ApiError && error.status === 401) {
        this.clearToken(); this.publish({ user: null, error: null });
      }
      throw error;
    }
  };

  // 쿠키를 교체하는 요청은 순서대로 보냅니다. 지원 브라우저에서는 다른 탭과도 잠금을 공유합니다.
  private serialize<T>(work: () => Promise<T>): Promise<T> {
    const result = this.mutations.catch(() => {}).then(() => {
      if (typeof navigator !== "undefined" && navigator.locks) return navigator.locks.request("tradeflow-auth", work);
      return work();
    });
    this.mutations = result;
    return result;
  }

  private acceptToken(pair: TokenResponse) {
    this.token = pair.access_token;
    clearTimeout(this.timer);
    // 만료 30초 전에 한 번 갱신합니다. 실패한 갱신을 자동 반복하지 않습니다.
    this.timer = setTimeout(() => { void this.refreshSession().catch(() => {}); }, Math.max(1000, (pair.expires_in - 30) * 1000));
  }

  // StrictMode·여러 API에서 동시에 필요해도 Refresh 요청은 하나만 실행합니다.
  private refreshAccess(): Promise<string> {
    if (this.refreshPromise) return this.refreshPromise;
    const version = this.version;
    const promise = this.serialize(() => this.api.refresh()).then(pair => {
      this.check(version); this.acceptToken(pair); return pair.access_token;
    });
    this.refreshPromise = promise;
    void promise.finally(() => { if (this.refreshPromise === promise) this.refreshPromise = undefined; }).catch(() => {});
    return promise;
  }

  restore = (): Promise<void> => {
    if (!this.restorePromise) this.restorePromise = this.restoreOnce();
    return this.restorePromise;
  };
  private async restoreOnce() {
    const version = this.version;
    try {
      const token = await this.refreshAccess();
      const user = await this.api.me(token);
      this.check(version); this.publish({ user, error: null });
    } catch (error) {
      if (version !== this.version) return;
      this.clearToken();
      this.publish({ user: null, error: error instanceof ApiError && error.status === 401 ? null : "로그인 상태를 확인하지 못했습니다. 다시 확인해주세요." });
    } finally {
      if (version === this.version) this.publish({ restoring: false });
    }
  }

  login = async (input: LoginInput): Promise<void> => {
    const version = ++this.version;
    this.clearToken();
    this.publish({ busy: true, error: null });
    try {
      const pair = await this.serialize(() => this.api.login(input));
      this.check(version); this.acceptToken(pair);
      const user = await this.api.me(pair.access_token);
      this.check(version); this.publish({ user });
    } catch (error) {
      if (version === this.version) { this.clearToken(); this.publish({ user: null }); }
      throw error;
    } finally {
      if (version === this.version) this.publish({ busy: false, restoring: false });
    }
  };

  refreshSession = async (): Promise<void> => {
    const version = this.version;
    try {
      const token = await this.refreshAccess();
      const user = await this.api.me(token);
      this.check(version); this.publish({ user, restoring: false, error: null });
    } catch (error) {
      if (version === this.version) {
        if (error instanceof ApiError && error.status === 401) { this.clearToken(); this.publish({ user: null }); }
        this.publish({ restoring: false, error: error instanceof ApiError && error.status === 401 ? null : "로그인 상태를 확인하지 못했습니다. 다시 확인해주세요." });
      }
      throw error;
    }
  };

  // 먼저 진행 중인 응답을 무효화하고, 쿠키 교체가 끝난 뒤 서버에 로그아웃을 요청합니다.
  logout = async (): Promise<void> => {
    const version = ++this.version;
    const previousToken = this.token;
    this.clearToken(); this.publish({ busy: true, error: null });
    try {
      await this.serialize(() => this.api.logout());
      this.check(version); this.publish({ user: null });
    } catch (error) {
      if (version === this.version) {
        this.token = previousToken;
        this.publish({ error: "로그아웃하지 못했습니다. 다시 시도해주세요." });
      }
      throw error;
    } finally {
      if (version === this.version) this.publish({ busy: false, restoring: false });
    }
  };

  dispose() { ++this.version; this.clearToken(); this.listeners.clear(); }
}

export const authSession = new AuthSession();
if (import.meta.hot) import.meta.hot.dispose(() => authSession.dispose());
