import type { CSSProperties } from "react";

const colors: Record<string, string> = {
  BTC: "#f99c20",
  ETH: "#7873ec",
  SOL: "#192c36",
  USDT: "#2eac96",
  XRP: "#232931",
  WLD: "#252930",
  FET: "#293157",
  RENDER: "#df4653",
  INJ: "#1f9ddb",
  ARB: "#377dbc",
  MEME: "#d9a325",
  PEPE: "#509c50",
  BONK: "#edab27",
  FLOKI: "#c07c39",
  WIF: "#ae8d77",
  OP: "#fb3b55",
  ENS: "#6298ed",
  APT: "#172c31",
  SUI: "#73b6e7",
  NEAR: "#263635",
};

// 주요 코인은 직접 그린 벡터 심볼을 사용하고, 나머지는 종목 이니셜로 구별합니다.
export default function CoinIcon({
  symbol,
  className = "",
}: {
  symbol: string;
  className?: string;
}) {
  const style = {
    "--coin-color": colors[symbol] ?? "#7187ba",
  } as CSSProperties;
  return (
    <span
      className={`coin-icon coin-icon--${symbol.toLowerCase()} ${className}`}
      style={style}
      aria-hidden="true"
    >
      {symbol === "BTC" ? (
        <b className="bitcoin-symbol">₿</b>
      ) : symbol === "ETH" ? (
        <svg viewBox="0 0 30 40" fill="none">
          <path
            d="M15 1 1 23l14-7 14 7L15 1Z"
            fill="currentColor"
            opacity=".9"
          />
          <path d="m1 25 14 14 14-14-14 8-14-8Z" fill="currentColor" />
          <path d="M15 1v15l14 7L15 1Z" fill="#ffffff" opacity=".3" />
        </svg>
      ) : symbol === "SOL" ? (
        <svg viewBox="0 0 34 30">
          <path d="m6 3 27 0-6 6H0l6-6Z" fill="#70e4c2" />
          <path d="M0 12h27l6 6H6l-6-6Z" fill="#9c8ef9" />
          <path d="M6 21h27l-6 6H0l6-6Z" fill="#63c9e9" />
        </svg>
      ) : symbol === "USDT" ? (
        <b>₮</b>
      ) : symbol === "XRP" ? (
        <svg
          viewBox="0 0 30 30"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
        >
          <path d="m4 5 7 7a6 6 0 0 0 8 0l7-7M4 25l7-7a6 6 0 0 1 8 0l7 7" />
        </svg>
      ) : (
        <b className="coin-initial">
          {symbol === "PEPE"
            ? "P"
            : symbol === "BONK"
              ? "B"
              : symbol.slice(0, 1)}
        </b>
      )}
    </span>
  );
}
