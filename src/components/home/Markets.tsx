import {
  ArrowUpRight,
  BarChart3,
  ChevronRight,
  Flame,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { marketGroups, formatMarketPrice } from "../../data/home";
import type { MarketGroup } from "../../data/home";
import CoinIcon from "../ui/CoinIcon";
import Sparkline from "../ui/Sparkline";
import "./Markets.css";

const groupIcons = {
  volume: BarChart3,
  recent: Flame,
  gainers: TrendingUp,
  losers: TrendingDown,
};

// 시세 섹션은 네 가지 순위 카드를 동일한 구조로 렌더링합니다.
export default function Markets({ onViewAll }: { onViewAll: () => void }) {
  return (
    <section
      className="container markets-section"
      id="markets"
      aria-labelledby="markets-title"
    >
      <div className="section-heading">
        <div className="market-section-title">
          <div className="section-heading-title">
            <BarChart3 size={23} strokeWidth={2.3} />
            <h2 id="markets-title">시장 한눈에 보기</h2>
            <span className="sample-badge">샘플 데이터</span>
          </div>
          <p>주요 가상자산의 시장 흐름을 다양한 기준으로 확인하세요.</p>
        </div>
        <button className="text-link" onClick={onViewAll}>
          전체 시세 보기 <ChevronRight size={15} />
        </button>
      </div>
      <div className="market-grid">
        {marketGroups.map((group) => (
          <MarketCard key={group.id} group={group} />
        ))}
      </div>
      <p className="sample-footnote">
        <span />
        화면 구성을 위한 예시 시세입니다. 실제 시장 데이터와 연동되어 있지
        않습니다.
        <ArrowUpRight size={11} aria-hidden="true" />
      </p>
    </section>
  );
}

function MarketCard({ group }: { group: MarketGroup }) {
  const Icon = groupIcons[group.id];
  return (
    <article
      className={`market-card market-card--${group.id}`}
      aria-labelledby={`market-${group.id}`}
    >
      <header className="market-card-heading">
        <span className="market-category-icon">
          <Icon size={17} strokeWidth={2.3} />
        </span>
        <h3 id={`market-${group.id}`}>{group.title}</h3>
        <span className="market-currency">KRW</span>
      </header>
      <div className="market-table-wrap">
        <table className="market-table">
          <caption className="sr-only">
            {group.description}. 가격과 등락률은 샘플입니다.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="market-rank">
                #
              </th>
              <th scope="col">종목</th>
              <th scope="col" className="market-price">
                현재가
              </th>
              <th scope="col" className="market-change">
                변동률<span>24H</span>
              </th>
              <th scope="col" className="market-chart">
                흐름<span>7D</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {group.markets.map((market, index) => (
              <tr key={market.symbol}>
                <td className="market-rank">{index + 1}</td>
                <td>
                  <span className="market-asset">
                    <CoinIcon symbol={market.symbol} />
                    <span>
                      <strong>{market.symbol}</strong>
                      <small title={market.name}>{market.name}</small>
                    </span>
                  </span>
                </td>
                <td className="market-price">
                  {formatMarketPrice(market.price)}
                </td>
                <td
                  className={`market-change ${market.change >= 0 ? "text-up" : "text-down"}`}
                >
                  {market.change > 0 ? "+" : ""}
                  {market.change.toFixed(2)}
                  <span>%</span>
                </td>
                <td className="market-chart">
                  <Sparkline
                    values={market.history}
                    tone={market.change >= 0 ? "green" : "red"}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
