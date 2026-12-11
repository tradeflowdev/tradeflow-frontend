type LogoProps = { compact?: boolean };

// 헤더와 푸터가 같은 로고를 공유하며, 벡터 막대는 화면 크기에 관계없이 선명합니다.
export default function Logo({ compact = false }: LogoProps) {
  return (
    <span className={`logo ${compact ? "logo--compact" : ""}`}>
      <span className="logo-symbol" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>
        Trade<span className="logo-accent">Flow</span>
      </span>
    </span>
  );
}
