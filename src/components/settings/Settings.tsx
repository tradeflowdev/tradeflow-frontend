import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { ApiError, identityApi } from "../../lib/identityApi";
import type { UpbitStatus } from "../../lib/identityApi";
import "./Settings.css";

// 로그인·계정 변경 시 폼을 다시 만들어 다른 사용자의 키 입력과 상태가 남지 않게 합니다.
export default function Settings({ onLogin }: { onLogin: () => void }) {
  const auth = useAuth();
  if (auth.restoring) return <section className="settings-page container"><p>로그인 상태를 확인하고 있습니다.</p></section>;
  if (!auth.user) return <section className="settings-page container"><h1>설정</h1><p>로그인 후 Upbit 계정을 연결할 수 있습니다.</p><button className="button button--primary" onClick={onLogin}>로그인</button></section>;
  return <UpbitSettings key={auth.user.id} />;
}

function UpbitSettings() {
  const auth = useAuth();
  const [status, setStatus] = useState<UpbitStatus | null>(null);
  const [keys, setKeys] = useState({ access_key: "", secret_key: "" });
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const mounted = useRef(false);
  const { withAccessToken } = auth;

  // 등록 상태만 읽습니다. 서버는 키 원문·암호문을 브라우저에 반환하지 않습니다.
  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    void withAccessToken(identityApi.upbitStatus).then(result => {
      if (!cancelled) setStatus(result);
    }).catch(reason => {
      if (!cancelled) setError(reason instanceof ApiError ? reason.message : "연결 정보를 확인하지 못했습니다.");
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; mounted.current = false; };
  }, [withAccessToken]);

  async function refreshStatus() {
    setLoading(true); setError(""); setMessage("");
    try {
      const result = await withAccessToken(identityApi.upbitStatus);
      if (mounted.current) setStatus(result);
    } catch (reason) {
      if (mounted.current) setError(reason instanceof ApiError ? reason.message : "연결 정보를 확인하지 못했습니다.");
    } finally { if (mounted.current) setLoading(false); }
  }

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (!keys.access_key || !keys.secret_key || /\s/.test(keys.access_key + keys.secret_key)) {
      setError("Access Key와 Secret Key를 공백 없이 입력해 주세요."); return;
    }
    submitting.current = true; setPending(true); setError(""); setMessage("");
    // 입력은 컴포넌트 메모리에만 두며 전송 시작 후 필드를 비웁니다. 실패 시에도 원문을 다시 표시하지 않습니다.
    const input = { ...keys };
    setKeys({ access_key: "", secret_key: "" });
    try {
      const result = await withAccessToken(token => identityApi.registerUpbit(token, input));
      if (mounted.current) { setStatus(result); setMessage("Upbit 인증과 조회 권한을 확인하고 키를 등록했습니다. 자동매매는 시작되지 않습니다."); }
    } catch (reason) {
      if (mounted.current) {
        setError(reason instanceof ApiError ? reason.message : "키를 등록하지 못했습니다.");
        // 응답 유실·중복 요청으로 저장됐을 수 있으므로 등록을 재전송하지 않고 상태만 다시 확인합니다.
        try { const result = await withAccessToken(identityApi.upbitStatus); if (mounted.current) setStatus(result); } catch { /* 기존 오류를 유지합니다. */ }
      }
    } finally {
      input.access_key = ""; input.secret_key = "";
      submitting.current = false;
      if (mounted.current) setPending(false);
    }
  }

  async function disconnect() {
    if (submitting.current || !status?.disconnect_allowed) return;
    submitting.current = true; setPending(true); setError(""); setMessage("");
    try {
      await withAccessToken(identityApi.disconnectUpbit);
      if (mounted.current) { setStatus({ connected: false, verified_at: null, disconnect_allowed: false, disconnect_reason: null }); setMessage("Upbit 연결을 해제했습니다."); }
    } catch (reason) { if (mounted.current) setError(reason instanceof ApiError ? reason.message : "연결을 해제하지 못했습니다."); }
    finally { submitting.current = false; if (mounted.current) setPending(false); }
  }

  return <section className="settings-page container">
    <p className="settings-eyebrow">ACCOUNT SETTINGS</p><h1>설정</h1>
    <article className="settings-card" aria-busy={pending || loading}>
      <div className="settings-card-heading"><h2>Upbit API Key</h2><span className={`settings-badge ${status?.connected ? "is-connected" : ""}`}>{loading ? "확인 중" : status ? status.connected ? "등록됨" : "미등록" : "확인 필요"}</span></div>
      <p>모의투자는 키 없이 이용할 수 있습니다. 실전투자는 유효한 키를 등록해야 합니다.</p>
      <p>메인포켓에서 <strong>자산조회·주문조회·주문하기</strong>만 선택하고, TradeFlow 서버가 사용하는 공인 IP를 허용 IP로 등록해 주세요.</p>
      <a className="text-link" href="https://upbit.com/mypage/open_api_management" target="_blank" rel="noreferrer">Upbit API Key 관리 열기 ↗</a>
      {!loading && status && !status.connected && <form onSubmit={register} autoComplete="off">
        {(["access_key", "secret_key"] as const).map(field => <div className="settings-field" key={field}>
          <label htmlFor={`upbit-${field}`}>{field === "access_key" ? "Access Key" : "Secret Key"}</label>
          <input id={`upbit-${field}`} type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} required disabled={pending}
            value={keys[field]} onChange={event => setKeys(previous => ({ ...previous, [field]: event.target.value }))}
            placeholder={`${field === "access_key" ? "Access Key" : "Secret Key"}를 입력해 주세요`} />
        </div>)}
        <p className="settings-note">입력한 키는 인증과 조회 권한을 확인한 뒤 암호화하여 저장합니다. 주문하기 권한은 전략 활성화 전에 확인합니다.</p>
        <button className="button button--primary" disabled={pending} type="submit">{pending ? "Upbit 확인 중…" : "검증 후 등록"}</button>
      </form>}
      {!loading && status?.connected && <div className="settings-connection">
        <p>마지막 인증 확인: {status.verified_at ? new Date(status.verified_at).toLocaleString("ko-KR") : "확인 필요"}</p>
        <p className="settings-note">등록된 키는 다시 표시하지 않습니다. 등록 이후 변경된 키 상태는 전략 활성화 전에 다시 확인합니다.</p>
        <p className="settings-note">연결 해제는 활성 전략·TradeFlow 포지션·미체결 및 처리 중 주문이 모두 없어야 가능합니다.</p>
        <button type="button" className="button button--outline" disabled={pending || !status.disconnect_allowed} onClick={() => { void disconnect(); }}>연결 해제</button>
        {status.disconnect_reason && <p className="settings-note">{status.disconnect_reason}</p>}
      </div>}
      {message && <p className="settings-success" role="status">{message}</p>}
      {error && <p className="settings-error" role="alert">{error}</p>}
      <button className="text-link" type="button" disabled={pending || loading} onClick={() => { void refreshStatus(); }}>등록 상태 다시 확인</button>
    </article>
  </section>;
}
