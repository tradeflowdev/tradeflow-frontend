import {
  ArrowRight,
  CircleHelp,
  Compass,
  Layers3,
  ShieldCheck,
  Waves,
  Zap,
} from "lucide-react";
import { strategies } from "../../data/home";
import type { StrategySample } from "../../data/home";
import Sparkline from "../ui/Sparkline";
import "./Strategies.css";

const icons = { orange: Compass, blue: Waves, purple: Layers3 };

// 전략 소개와 샘플 그래프를 분리하고, 실제 성과가 없다는 상태를 카드에 명시합니다.
export default function Strategies({
  onDetail,
}: {
  onDetail: (strategy: StrategySample) => void;
}) {
  return (
    <section
      className="container strategies-section"
      id="strategies"
      aria-labelledby="strategies-title"
    >
      <div className="section-heading">
        <div>
          <div className="section-heading-title">
            <Zap size={22} strokeWidth={2.1} />
            <h2 id="strategies-title">인기 전략 둘러보기</h2>
          </div>
          <p className="strategies-subtitle">
            전략의 원리를 살펴보고, 나에게 맞는 흐름을 찾아보세요.
          </p>
        </div>
        <a className="text-link" href="#strategy-grid">
          전략 미리보기 <ArrowRight size={14} />
        </a>
      </div>
      <div className="strategy-grid" id="strategy-grid">
        {strategies.map((strategy) => {
          const Icon = icons[strategy.tone];
          return (
            <article
              className={`strategy-card strategy-card--${strategy.tone}`}
              key={strategy.id}
            >
              <div className="strategy-card-top">
                <span className="strategy-icon">
                  <Icon size={23} strokeWidth={1.8} />
                </span>
                <div className="strategy-card-identity">
                  <h3>{strategy.title}</h3>
                  <div className="strategy-tags">
                    <span>{strategy.category}</span>
                    <span>{strategy.period}</span>
                  </div>
                </div>
                <span className="strategy-market-label">{strategy.symbol}</span>
              </div>
              <p className="strategy-description">{strategy.description}</p>
              <div className="strategy-chart-row">
                <span>
                  <small>성과 데이터</small>
                  <strong>
                    집계 전 <CircleHelp size={11} />
                  </strong>
                </span>
                <div className="strategy-chart">
                  <Sparkline
                    values={strategy.history}
                    tone="blue"
                    label={`${strategy.title}: 실제 성과가 아닌 샘플 그래프`}
                  />
                  <small>예시 그래프</small>
                </div>
              </div>
              <div className="strategy-card-footer">
                <span>
                  <ShieldCheck size={12} />
                  모의투자부터 차근차근
                </span>
                <button
                  className="button button--soft"
                  onClick={() => onDetail(strategy)}
                >
                  전략 상세보기 <ArrowRight size={12} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
