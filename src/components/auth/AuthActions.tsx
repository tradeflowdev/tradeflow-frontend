import { ArrowRight } from "lucide-react";
import { goToHome } from "../../lib/navigation";
import { useAuth } from "./AuthProvider";
import "./AuthActions.css";

// 헤더에 현재 회원과 로그아웃 상태를 표시합니다.
export default function AuthActions({ onLogin, onSignup, landing = false }: { onLogin: () => void; onSignup?: () => void; landing?: boolean }) {
  const auth = useAuth();
  const working = auth.restoring || auth.busy;
  return <div className={`auth-actions ${landing ? "auth-actions--landing" : ""}`}>
    {auth.user ? <>
      <button className="auth-user" onClick={goToHome} disabled={working}>{auth.user.nickname}<span>님</span></button>
      <button className="auth-logout" onClick={() => { void auth.logout().catch(() => {}); }} disabled={working}>{auth.busy ? "처리 중…" : "로그아웃"}</button>
    </> : <>
      <button className={landing ? "landing-login" : "button button--outline"} disabled={working} onClick={onLogin}>{auth.restoring ? "확인 중…" : "로그인"}{landing && <ArrowRight size={15} />}</button>
      {onSignup && <button className="button button--primary" disabled={working} onClick={onSignup}>회원가입</button>}
    </>}
    {auth.error && <div className="auth-session-error" role="alert"><span>{auth.error}</span><button disabled={working} onClick={() => { void (auth.error?.startsWith("로그아웃") ? auth.logout() : auth.retry()).catch(() => {}); }}>다시 시도</button></div>}
  </div>;
}
