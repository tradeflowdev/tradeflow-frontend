import { useId } from "react";

type SparklineProps = {
  values: readonly number[];
  tone?: "green" | "red" | "blue";
  area?: boolean;
  label?: string;
  className?: string;
};

// 데이터를 SVG 좌표로 정규화하므로 같은 컴포넌트를 작은 시세 차트와 큰 히어로에 사용합니다.
export default function Sparkline({
  values,
  tone = "green",
  area = false,
  label,
  className = "",
}: SparklineProps) {
  const gradientId = useId().replace(/:/g, "");
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const range = maximum - minimum || 1;
  const points = values.map(
    (value, index) =>
      `${4 + (index / Math.max(values.length - 1, 1)) * 192},${52 - ((value - minimum) / range) * 42}`,
  );
  const color = { green: "#21b980", red: "#ed6579", blue: "#587bf6" }[tone];
  const last = points.at(-1)?.split(",") ?? ["0", "0"];

  return (
    <svg
      className={`sparkline ${className}`}
      viewBox="0 0 200 60"
      preserveAspectRatio="none"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {area && (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity=".2" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon
            points={`4,60 ${points.join(" ")} 196,60`}
            fill={`url(#${gradientId})`}
          />
        </>
      )}
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {area && <circle cx={last[0]} cy={last[1]} r="2" fill={color} />}
    </svg>
  );
}
