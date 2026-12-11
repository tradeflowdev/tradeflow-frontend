import {
  Bot,
  ChartNoAxesCombined,
  CircleCheck,
  Layers,
  Radio,
  ShieldCheck,
} from "lucide-react";
import "./Overview.css";

// 기능 설명은 사용자에게 제공할 경험을 소개하고, 지표는 예시와 실제 연결 상태를 구분합니다.
const features = [
  {
    title: "자동 전략 실행",
    description: (
      <>
        설정한 전략과 조건에 따라
        <br />
        자동매매 흐름을 관리합니다.
      </>
    ),
    icon: Bot,
  },
  {
    title: "실시간 모니터링",
    description: (
      <>
        자산, 포지션, 거래 내역을
        <br />
        한곳에서 확인합니다.
      </>
    ),
    icon: ChartNoAxesCombined,
  },
  {
    title: "리스크 관리",
    description: (
      <>
        손절·익절과 최대 손실 등<br />
        위험 관리 조건을 설정합니다.
      </>
    ),
    icon: ShieldCheck,
  },
];
const statistics = [
  { label: "등록 전략 예시", value: "3", unit: "개", icon: Layers },
  {
    label: "모의 거래 예시",
    value: "128",
    unit: "건",
    icon: ChartNoAxesCombined,
  },
  { label: "자동매매 예시", value: "3", unit: "개", icon: Radio },
  { label: "API 연결 상태", value: "미연결", unit: "", icon: CircleCheck },
];

export default function Overview() {
  return (
    <section
      className="container overview-section"
      id="features"
      aria-label="핵심 기능과 서비스 현황"
    >
      <div className="features-block">
        <div className="overview-title">
          <h2>TradeFlow의 핵심 기능</h2>
          <p>자동매매에 필요한 흐름을, 한곳에서.</p>
        </div>
        <div className="feature-grid">
          {features.map(({ title, description, icon: Icon }) => (
            <article className="feature-card" key={title}>
              <span className="feature-icon">
                <Icon size={24} strokeWidth={1.8} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="service-status-block">
        <div className="overview-title">
          <h2>한눈에 보는 서비스 현황</h2>
          <span className="status-preview-label">
            <i />
            UI 미리보기
          </span>
        </div>
        <div className="statistics-grid">
          {statistics.map(({ label, value, unit, icon: Icon }) => (
            <div className="statistic" key={label}>
              <Icon size={20} strokeWidth={1.8} />
              <strong>
                {value}
                <span>{unit}</span>
              </strong>
              <small>{label}</small>
            </div>
          ))}
        </div>
        <p className="statistics-note">
          학습용 샘플 지표이며 실제 운영 현황이 아닙니다.
        </p>
      </div>
    </section>
  );
}
