import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { authSession } from "../../lib/authSession";
import type { AuthState } from "../../lib/authSession";

const AuthContext = createContext<AuthState | null>(null);

// 화면 전체가 같은 로그인 상태를 사용하고 새로고침 시 쿠키로 복원합니다.
export function AuthProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(authSession.subscribe, authSession.getSnapshot);
  useEffect(() => { void authSession.restore(); }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const state = useContext(AuthContext);
  if (!state) throw new Error("AuthProvider 안에서 사용해야 합니다.");
  return { ...state, login: authSession.login, logout: authSession.logout, retry: authSession.refreshSession, withAccessToken: authSession.withAccessToken };
}
