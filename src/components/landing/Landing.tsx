import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ChartNoAxesCombined, Check, Coins, Layers, ShieldCheck, Workflow } from "lucide-react";
import mascot from "../../assets/mascot.png";
import logo from "../../assets/logo.png";
import PreviewDialog from "../ui/PreviewDialog";
import type { DialogState } from "../ui/PreviewDialog";
import { createLandingScene } from "../../lib/landingScene";
import "./Landing.css";
import AuthActions from "../auth/AuthActions";
import { useAuth } from "../auth/AuthProvider";
import { goToHome } from "../../lib/navigation";

// 텍스트와 아이콘은 실제 HTML로 만들어 물리 엔진과 스크롤 장면이 함께 움직입니다.
const questions = [
  "지금 매수해도 괜찮을까?", "내 전략, 잘 돌아가고 있나?",
  "주문은 제대로 들어갔을까?", "차트를 계속 보고 있어야 할까?",
  "일단 모의투자로 시작해볼까?", "지금 내 자산은 얼마지?",
  "왜 매수했는지 알고 싶어", "내가 정한 기준대로, 흔들림 없이.",
  "거래 내역을 한눈에 보고 싶어", "잠깐 쉬어도 괜찮을까?",
];
const symbols = [ChartNoAxesCombined, ShieldCheck, Workflow, Coins, Layers, Check];

export default function Landing() {
  const auth = useAuth();
  const sceneRef = useRef<HTMLElement>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);

  // StrictMode 재실행과 페이지 이동 때 물리 엔진·이벤트·애니메이션을 정리합니다.
  useEffect(() => {
    if (!sceneRef.current) return;
    return createLandingScene(sceneRef.current);
  }, []);

  return (
    <div className="landing-page">
      <a className="skip-link" href="#landing-finish">소개 건너뛰기</a>
      <header className="landing-nav">
        <a className="landing-brand" href="/" aria-label="TradeFlow 첫 화면">
          <img src={logo} alt="TradeFlow" />
        </a>
        <AuthActions landing onLogin={() => setDialog({ kind: "login" })} />
      </header>

      <main>
        <section ref={sceneRef} className="landing-story" aria-label="TradeFlow 서비스 소개">
          <div className="landing-stage">
            <div className="landing-backdrop" aria-hidden="true">
              <div className="landing-orbit landing-orbit--one" />
              <div className="landing-orbit landing-orbit--two" />
              <span className="landing-grid" />
            </div>

            <div className="landing-intro">
              <p className="landing-eyebrow"><span /> YOUR STRATEGY. YOUR FLOW.</p>
              <h1>차트 앞에 없어도,<br />나의 전략은 <em>흐르니까.</em></h1>
              <p className="landing-description">흩어진 고민은 모으고, 거래는 나의 기준대로.<br className="landing-mobile-break" /> TradeFlow와 함께 시작해요.</p>
            </div>

            <div className="landing-pieces" aria-hidden="true">
              {questions.map((text, index) => (
                <div className={`landing-piece landing-bubble ${index % 3 === 0 ? "landing-bubble--mint" : ""}`} key={text}>
                  <span className="landing-bubble-dot" />{text}
                </div>
              ))}
              {symbols.map((Icon, index) => (
                <div className={`landing-piece landing-tile landing-tile--${index % 3}`} key={index}><Icon size={27} strokeWidth={1.7} /></div>
              ))}
            </div>

            <div className="landing-gather-label" aria-hidden="true">흩어져 있던 고민들이,<br /><strong>하나의 흐름으로.</strong></div>
            <div className="landing-convergence" aria-hidden="true"><i /><i /><i /></div>

            <div className="landing-mascot" aria-hidden="true">
              <img src={mascot} alt="" draggable={false} />
            </div>
            <div className="landing-mascot-shadow" aria-hidden="true" />
            <div className="landing-sparkles" aria-hidden="true"><span>✦</span><span>✧</span><span>✦</span><span>✧</span></div>

            <div className="landing-finale">
              <span className="landing-final-label">MEET YOUR NEW FLOW</span>
              <h2>반가워요,<br className="landing-mobile-break" /> <span>TradeFlow</span>예요.</h2>
              <p>전략부터 주문, 자산까지. 하나의 흐름으로 연결할게요.</p>
            </div>
            <div className="landing-scroll-cue" aria-hidden="true"><span>SCROLL TO FIND YOUR FLOW</span><ArrowDown size={18} /></div>
            <div className="landing-progress" aria-hidden="true"><span /></div>
          </div>
        </section>

        {/* 모션을 건너뛰거나 끝까지 본 사용자 모두 버튼으로 다음 행동을 선택합니다. */}
        <section className="landing-finish" id="landing-finish" aria-labelledby="landing-finish-title">
          <span className="landing-final-label">LET IT FLOW</span>
          <h2 id="landing-finish-title">이제, 나만의 흐름을 시작해볼까요?</h2>
          <p>내가 정한 전략으로 시작하는 자동매매.</p>
          <button className="landing-start" disabled={auth.restoring || auth.busy} onClick={() => auth.user ? goToHome() : setDialog({ kind: "login" })}>{auth.user ? "내 홈으로 이동" : "TradeFlow 시작하기"} <ArrowRight size={19} /></button>
          <button className="landing-replay" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>처음부터 다시 보기</button>
          <footer><span>© {new Date().getFullYear()} TradeFlow</span><a href="/home">기존 홈 미리보기 <ArrowRight size={13} /></a></footer>
        </section>
      </main>
      <PreviewDialog dialog={dialog} onClose={() => setDialog(null)} onChange={setDialog} />
    </div>
  );
}
