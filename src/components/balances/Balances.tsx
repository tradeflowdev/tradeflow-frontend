import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { ApiError } from "../../lib/identityApi";
import { assetApi, AssetApiError, displayAmount } from "../../lib/assetApi";
import type { BalanceSnapshot } from "../../lib/assetApi";
import { navigateTo } from "../../lib/navigation";
import "./Balances.css";

// 회원 변경·로그아웃 중에는 이전 잔고 컴포넌트를 제거해 다른 계정의 정보가 남지 않게 합니다.
export default function Balances({ onLogin }: { onLogin: () => void }) {
  const auth = useAuth();
  if (auth.restoring || auth.busy) return <section className="balance-page container"><p>로그인 상태를 확인하고 있습니다.</p></section>;
  if (!auth.user) return <section className="balance-page container"><h1>실전 계좌 잔고</h1><p>로그인 후 본인의 Upbit 잔고를 확인할 수 있습니다.</p><button className="button button--primary" onClick={onLogin}>로그인</button></section>;
  return <AccountBalances key={auth.user.id} />;
}

function AccountBalances() {
  const { withAccessToken } = useAuth();
  const [snapshot, setSnapshot] = useState<BalanceSnapshot | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const sequence = useRef(0);

  // 화면 진입·사용자의 재조회에서만 호출합니다. 늦게 끝난 응답은 화면을 되살리지 않습니다.
  async function load() {
    const request = ++sequence.current;
    setLoading(true); setError(null); setSnapshot(null);
    try {
      const result = await withAccessToken(assetApi.balances);
      if (sequence.current === request) setSnapshot(result);
    } catch (reason) {
      if (sequence.current === request) setError(reason instanceof ApiError ? reason : new ApiError(0, "잔고를 조회하지 못했습니다."));
    } finally { if (sequence.current === request) setLoading(false); }
  }
  useEffect(() => {
    void load();
    return () => { ++sequence.current; };
  }, [withAccessToken]);

  return <section className="balance-page container">
    <p className="balance-eyebrow">LIVE ACCOUNT</p>
    <div className="balance-heading"><h1>실전 계좌 잔고</h1><button className="button button--outline" disabled={loading} onClick={() => { void load(); }}>{loading ? "조회 중…" : "잔고 새로고침"}</button></div>
    <p className="balance-description">Upbit 메인포켓의 보유 자산입니다. 가용 잔고와 주문 등에 잠긴 잔고를 구분해 보여줍니다.</p>
    <article className="balance-card" aria-busy={loading}>
      {loading && <p role="status">Upbit 잔고를 확인하고 있습니다.</p>}
      {error && <div role="alert"><p>{error.message}</p>{error instanceof AssetApiError && ["upbit_not_connected", "upbit_connection_error"].includes(error.code) && <a className="text-link" href="/home/settings" onClick={event => { event.preventDefault(); navigateTo("/home/settings"); }}>Upbit 연결 설정으로 이동 →</a>}</div>}
      {snapshot && <>
        <p className="balance-time">조회 시각: {new Date(snapshot.fetched_at).toLocaleString("ko-KR")}</p>
        {snapshot.balances.length === 0 ? <p>조회된 보유 자산이 없습니다.</p> : <div className="balance-table-scroll"><table className="balance-table"><caption>Upbit 보유 자산별 잔고</caption><thead><tr><th scope="col">자산</th><th scope="col">가용 잔고</th><th scope="col">잠금 잔고</th><th scope="col">평균 매수가</th></tr></thead><tbody>
          {snapshot.balances.map(item => <tr key={item.currency}><th scope="row">{item.currency}</th><td>{displayAmount(item.balance)} <small>{item.currency}</small></td><td>{displayAmount(item.locked)} <small>{item.currency}</small></td><td>{item.currency === item.unit_currency ? "—" : <>{displayAmount(item.avg_buy_price)} <small>{item.unit_currency}</small></>}</td></tr>)}
        </tbody></table></div>}
      </>}
    </article>
    <p className="balance-note">계좌 전체 잔고이며 TradeFlow 전략에 배정된 금액과는 다를 수 있습니다. 잔고 조회나 키 등록으로 자동매매가 시작되지는 않습니다.</p>
  </section>;
}
