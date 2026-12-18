import { useEffect, useRef, useState } from "react";
import { signalApi, defaultParameters } from "../../lib/signalApi";
import type { Catalog, Markets, Evaluation, Frame, StrategyKind } from "../../lib/signalApi";
import "./SignalEvaluation.css";

const names: Record<StrategyKind, string> = { sma: "SMA 이동평균", rsi: "RSI 상대강도", macd: "MACD", donchian: "Donchian 채널", bollinger: "Bollinger 밴드" };
const labels: Record<string, string> = { short: "단기 기간", long: "장기 기간", period: "계산 기간", signal: "시그널 기간", oversold: "과매도 기준", overbought: "과매수 기준", multiplier: "표준편차 배수" };
const indicatorLabels: Record<string, string> = { short: "단기 SMA", long: "장기 SMA", rsi: "RSI", macd: "MACD선", signal: "시그널선", lower: "하단", middle: "중심선", upper: "상단" };
const rules: Record<StrategyKind, string> = {
  sma: "단기선이 장기선을 위로 교차하면 매수, 아래로 교차하면 매도 신호입니다.",
  rsi: "과매도 기준을 위로 교차하면 매수, 과매수 기준을 아래로 교차하면 매도 신호입니다.",
  macd: "MACD선이 시그널선을 위로 교차하면 매수, 아래로 교차하면 매도 신호입니다.",
  donchian: "종가가 직전 구간의 최고가를 위로 돌파하면 매수, 최저가를 아래로 돌파하면 매도 신호입니다.",
  bollinger: "종가가 하단 밖에서 밴드 안으로 돌아오면 매수, 상단 밖에서 돌아오면 매도 신호입니다.",
};
const reasons: Record<string, string> = {
  insufficient_history: "지표 준비에 필요한 완성 캔들이 아직 부족합니다.",
  unconfirmed_or_discontinuous: "미확정 캔들이 있거나 수집 구간이 이어지지 않아 평가를 보류했습니다.",
  confirmation_unavailable: "이 종목·시간봉의 최신 캔들 확인이 아직 완료되지 않았습니다.",
  market_catalog_stale: "종목 목록을 최신으로 확인하지 못했습니다.", market_unavailable: "현재 거래지원 목록에서 확인할 수 없는 종목입니다.",
  invalid_data: "수집 데이터를 확인할 수 없어 평가를 보류했습니다.",
};

// 평가할 설정만 메모리에 유지합니다. 저장·전략 활성화·주문을 실행하지 않습니다.
export default function SignalEvaluation() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [markets, setMarkets] = useState<Markets | null>(null);
  const [kind, setKind] = useState<StrategyKind>("sma");
  const [parameters, setParameters] = useState<Record<string, number>>({});
  const [market, setMarket] = useState("");
  const [frame, setFrame] = useState<Frame>("15m");
  const [result, setResult] = useState<Evaluation | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const sequence = useRef(0);
  const active = useRef<AbortController | null>(null);
  const option = catalog?.strategies.find(item => item.kind === kind);

  // 목록/기본값을 서버에서 읽고 화면 이탈·재조회 때 이전 요청을 취소합니다.
  useEffect(() => {
    const controller = new AbortController();
    ++sequence.current; active.current?.abort();
    setCatalog(null); setMarkets(null); setResult(null); setError(""); setBusy(false);
    Promise.all([signalApi.catalog(controller.signal), signalApi.markets(controller.signal)]).then(([nextCatalog, nextMarkets]) => {
      if (controller.signal.aborted) return;
      const initial = nextCatalog.strategies.find(item => item.kind === "sma")!;
      setCatalog(nextCatalog); setMarkets(nextMarkets); setKind(initial.kind); setParameters(defaultParameters(initial));
      setMarket(nextMarkets.items.find(item => item.code === "KRW-BTC")?.code ?? nextMarkets.items[0]?.code ?? "");
    }).catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "설정을 불러오지 못했습니다."); });
    return () => { controller.abort(); active.current?.abort(); ++sequence.current; };
  }, [reload]);

  // 입력이 바뀌는 즉시 결과를 지워 다른 설정의 신호가 남지 않게 합니다.
  function change(update: () => void) {
    ++sequence.current; active.current?.abort(); setResult(null); setError(""); setBusy(false); update();
  }
  async function evaluate() {
    const request = ++sequence.current;
    active.current?.abort(); const controller = new AbortController(); active.current = controller;
    setBusy(true); setError(""); setResult(null);
    try {
      const value = await signalApi.evaluate({ market, frame, strategy: { kind, ...parameters } }, controller.signal);
      if (sequence.current === request) setResult(value);
    } catch (reason) {
      if (sequence.current === request && !controller.signal.aborted) setError(reason instanceof Error ? reason.message : "평가하지 못했습니다.");
    } finally { if (sequence.current === request) setBusy(false); }
  }

  return <section className="signal-page container">
    <p className="signal-eyebrow">STRATEGY SIGNALS</p><h1>전략 신호 평가</h1>
    <p className="signal-intro">전략 설정을 선택해 최근 완성 캔들의 신호를 확인하세요. 이 화면에서는 전략을 저장하거나 자동매매를 시작하지 않습니다.</p>
    <div className="signal-layout">
      <form className="signal-card signal-form" onSubmit={event => { event.preventDefault(); void evaluate(); }}>
        <div className="signal-card-heading"><h2>평가 설정</h2><button type="button" className="text-link" onClick={() => setReload(value => value+1)}>목록 다시 불러오기</button></div>
        {!catalog && !error && <p role="status">선택 가능한 설정을 불러오고 있습니다.</p>}
        {catalog && markets && <>
          <label>전략<select value={kind} onChange={event => change(() => {
            const next = catalog.strategies.find(item => item.kind === event.target.value)!;
            setKind(next.kind); setParameters(defaultParameters(next));
          })}>{catalog.strategies.map(item => <option key={item.kind} value={item.kind}>{names[item.kind]}</option>)}</select></label>
          <p className="signal-rule">{rules[kind]}</p>
          <div className="signal-fields">
            <label>종목<select value={market} onChange={event => change(() => setMarket(event.target.value))}>{markets.items.map(item => <option key={item.code} value={item.code}>{item.name} ({item.code})</option>)}</select></label>
            <label>시간봉<select value={frame} onChange={event => change(() => setFrame(event.target.value as Frame))}>{[["15m", "15분"], ["1h", "1시간"], ["4h", "4시간"], ["1d", "1일"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            {option && Object.entries(option.parameters).map(([name, item]) => <label key={kind+name}>{labels[name] ?? name}<select value={parameters[name]} onChange={event => change(() => setParameters(current => ({ ...current, [name]: Number(event.target.value) })))}>{item.choices.map(value => <option key={value} value={value}>{value}{value === item.default ? " (기본)" : ""}</option>)}</select></label>)}
          </div>
          {!markets.current && <p role="status">종목 목록이 오래되어 평가할 수 없습니다. 목록을 다시 불러와 주세요.</p>}
          {!markets.items.length && <p role="status">평가 가능한 종목 목록이 없습니다.</p>}
          <p className="signal-hint">선택한 설정과 초기값 안정화에 필요한 데이터가 확보된 뒤 평가합니다. 아직 수집되지 않은 종목은 평가가 보류될 수 있습니다.</p>
        </>}
        {error && <p className="signal-error" role="alert">{error}</p>}
        <button className="button button--primary" type="submit" disabled={!catalog || !market || !markets?.current || busy}>{busy ? "평가 중…" : "신호 평가하기"}</button>
      </form>
      <article className="signal-card signal-result" aria-busy={busy} aria-live="polite">
        <h2>평가 결과</h2>
        {busy ? <p role="status">완성 캔들과 지표를 확인하고 있습니다.</p> : !result ? <p className="signal-empty">설정을 선택하고 신호 평가하기를 누르세요.</p> : result.status === "deferred" ? <>
          <strong className="signal-status signal-status--deferred">평가 보류</strong><p>{reasons[result.reason ?? ""] ?? "데이터를 확인할 수 없어 평가를 보류했습니다."}</p>
          <p className="signal-hint">필요 {result.required}개 · 확인 {result.available}개</p>
        </> : <>
          <strong className={`signal-status signal-status--${result.signal}`}>{result.signal === "buy" ? "매수 신호" : result.signal === "sell" ? "매도 신호" : "신호 없음 · 대기"}</strong>
          <p>{names[kind]} · {market} · {frame}</p><p className="signal-hint">평가 캔들 시작: {new Date(result.openedAt!).toLocaleString("ko-KR")}</p>
          <div className="signal-table-scroll"><table><caption>이전·현재 완성 캔들의 지표</caption><thead><tr><th>지표</th><th>이전</th><th>현재</th></tr></thead><tbody>{Object.entries(result.current!).map(([name, value]) => <tr key={name}><th scope="row">{indicatorLabels[name] ?? name}</th><td>{result.previous![name]}</td><td>{value}</td></tr>)}</tbody></table></div>
          <p className="signal-hint">완성 캔들 {result.available}개 사용 · 보정 캔들 {result.syntheticCount}개 포함</p>
          <p className="signal-hint">상위 시간봉 추세 필터는 적용하지 않았습니다. 신호가 실제 주문이나 체결을 뜻하지는 않습니다.</p>
        </>}
      </article>
    </div>
  </section>;
}
