import {
  ArrowRight,
  ChartNoAxesCombined,
  Coins,
  Infinity as InfinityIcon,
  MousePointer2,
} from "lucide-react";
import "./StartBanner.css";

// 페이지의 마지막 행동도 히어로와 같은 시작하기 흐름으로 연결합니다.
export default function StartBanner({ onStart }: { onStart: () => void }) {
  return (
    <section
      className="container start-banner"
      id="start"
      aria-labelledby="start-title"
    >
      <span className="start-banner-icon">
        <Coins size={31} strokeWidth={1.65} />
      </span>
      <div className="start-banner-copy">
        <h2 id="start-title">TradeFlow와 함께 자동매매 시작하기</h2>
        <p>전략에서 실행까지, 더 간편하고 명확한 투자 경험.</p>
      </div>
      <div className="start-banner-benefits">
        <span>
          <InfinityIcon size={24} />
          <span>
            <strong>하나로 이어지는 자동매매</strong>
            <small>전략과 실행을 한곳에서</small>
          </span>
        </span>
        <span>
          <ChartNoAxesCombined size={22} />
          <span>
            <strong>한눈에 보는 거래 흐름</strong>
            <small>자산과 주문 상태 모니터링</small>
          </span>
        </span>
        <span>
          <MousePointer2 size={22} />
          <span>
            <strong>쉽고 간편한 시작</strong>
            <small>모의투자로 먼저 경험하기</small>
          </span>
        </span>
      </div>
      <button className="button button--primary" onClick={onStart}>
        지금 시작하기 <ArrowRight size={15} />
      </button>
    </section>
  );
}
