import { useState } from "react";
import {
  ArrowRight,
  Bot,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  CircleHelp,
  House,
  LayoutGrid,
  Play,
  Settings2,
  ShieldCheck,
  Wallet,
  Zap,
} from "lucide-react";
import Logo from "../ui/Logo";
import CoinIcon from "../ui/CoinIcon";
import Sparkline from "../ui/Sparkline";
import "./Hero.css";

const assetFlow = [
  13, 16, 20, 18, 17, 23, 29, 30, 27, 29, 36, 38, 34, 36, 40, 45, 42, 44, 50,
  55, 52, 58, 64, 61, 66, 73,
];

// 소개와 주요 행동을 왼쪽에 두고, 실제 HTML 대시보드 예시를 오른쪽에 배치합니다.
export default function Hero({ onStart }: { onStart: () => void }) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero-inner">
        <div className="hero-copy">
          <span className="hero-eyebrow">
            <span />
            투자의 모든 흐름을, 더 명확하게
          </span>
          <h1 id="hero-title">
            TradeFlow<span>암호화폐 자동매매 서비스</span>
          </h1>
          <p className="hero-description">
            전략 설정부터 자동매매, 자산 모니터링까지.
            <br />
            복잡한 거래 흐름을 한곳에서 간편하게 관리하세요.
          </p>
          <div className="hero-actions">
            <button className="button button--primary" onClick={onStart}>
              시작하기 <ChevronRight size={17} />
            </button>
            <a className="button button--outline" href="#strategies">
              <LayoutGrid size={16} />
              전략 둘러보기
            </a>
          </div>
          <ul className="hero-benefits">
            {[
              "간편한 자동매매",
              "실시간 현황 확인",
              "체계적인 리스크 관리",
            ].map((benefit) => (
              <li key={benefit}>
                <Check size={14} strokeWidth={3} />
                {benefit}
              </li>
            ))}
          </ul>
        </div>
        <DashboardVisual />
      </div>
    </section>
  );
}

// 토글은 예시 화면의 표시 상태만 변경하며 실제 주문이나 네트워크 요청을 수행하지 않습니다.
function DashboardVisual() {
  const [running, setRunning] = useState(true);
  return (
    <div className="hero-scene" aria-label="자동매매 대시보드 미리보기">
      <div className="scene-glow" aria-hidden="true" />
      <div className="scene-orbit scene-orbit--back" aria-hidden="true" />
      <div className="floating-coin floating-coin--eth">
        <CoinIcon symbol="ETH" />
      </div>
      <div className="dashboard-frame">
        <aside className="visual-sidebar" aria-hidden="true">
          <span className="visual-sidebar-brand">
            <Logo compact />
          </span>
          <span className="visual-nav-active">
            <House size={17} />
          </span>
          <span>
            <ChartNoAxesCombined size={17} />
          </span>
          <span>
            <Wallet size={17} />
          </span>
          <span>
            <Bot size={17} />
          </span>
          <span className="visual-nav-bottom">
            <Settings2 size={16} />
          </span>
        </aside>
        <div className="visual-dashboard">
          <div className="visual-toolbar">
            <span className="visual-breadcrumb">
              워크스페이스 <ChevronRight size={9} /> 대시보드
            </span>
            <button
              className={`demo-toggle ${running ? "demo-toggle--on" : ""}`}
              role="switch"
              aria-checked={running}
              aria-label="샘플 대시보드 자동매매 표시 전환"
              onClick={() => setRunning(!running)}
            >
              <Play size={9} fill="currentColor" />
              자동매매 {running ? "ON" : "OFF"}
              <i />
            </button>
          </div>
          <div className="visual-heading">
            <h2>자동매매 현황</h2>
            <span
              className={`visual-status ${running ? "" : "visual-status--paused"}`}
            >
              <i />
              {running ? "실행 중" : "일시 정지"}
            </span>
            <span className="visual-demo-badge">DEMO</span>
          </div>
          <div className="visual-main-grid">
            <div className="visual-chart-card">
              <div className="visual-chart-label">
                샘플 자산 추이 <CircleHelp size={10} />
              </div>
              <strong className="visual-chart-value">
                12,480,000<span>원</span>
              </strong>
              <div className="visual-chart-caption">
                <span className="visual-chart-dot" />
                자동매매 포트폴리오 예시<span>최근 7일</span>
              </div>
              <div className="visual-chart-grid">
                <Sparkline
                  values={assetFlow}
                  area
                  label="실제 성과가 아닌 자산 흐름 예시 그래프"
                />
              </div>
              <div className="visual-chart-axis">
                <span>월</span>
                <span>화</span>
                <span>수</span>
                <span>목</span>
                <span>금</span>
                <span>토</span>
                <span>일</span>
              </div>
            </div>
            <div className="visual-stat-stack">
              <div className="visual-stat-card">
                <span className="visual-stat-icon">
                  <Wallet size={17} />
                </span>
                <div>
                  <small>총 자산 · 예시</small>
                  <strong>
                    12,480,000<span>원</span>
                  </strong>
                </div>
              </div>
              <div className="visual-stat-card">
                <span className="visual-stat-icon visual-stat-icon--green">
                  <ChartNoAxesCombined size={17} />
                </span>
                <div>
                  <small>누적 수익률</small>
                  <strong className="visual-no-performance">
                    —<em>집계 전</em>
                  </strong>
                </div>
              </div>
              <div className="visual-health-card">
                <ShieldCheck size={13} />
                <span>
                  리스크 관리 <b>설정 예시</b>
                </span>
                <Check size={11} />
              </div>
            </div>
          </div>
          <div className="visual-bottom-row">
            <span>
              <CoinIcon symbol="BTC" />
              BTC 추세추종
            </span>
            <span>
              <i />
              {running ? "신호 대기 중" : "표시 일시 정지"}
            </span>
            <span>
              모의투자 <ArrowRight size={10} />
            </span>
          </div>
        </div>
      </div>
      <div className="scene-orbit scene-orbit--front" aria-hidden="true" />
      <div className="floating-coin floating-coin--btc">
        <CoinIcon symbol="BTC" />
      </div>
      <div className="floating-coin floating-coin--sol">
        <CoinIcon symbol="SOL" />
      </div>
      <div className="scene-caption">
        <Zap size={11} />
        자동매매 대시보드 · 화면 예시
      </div>
    </div>
  );
}
