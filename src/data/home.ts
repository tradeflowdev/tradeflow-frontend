// 실제 API 응답으로 교체할 때 컴포넌트를 바꾸지 않도록 화면용 데이터 형식을 정의합니다.
export type MarketSample = {
  symbol: string;
  name: string;
  price: number;
  change: number;
  history: readonly number[];
};
export type MarketGroup = {
  id: "volume" | "recent" | "gainers" | "losers";
  title: string;
  description: string;
  markets: MarketSample[];
};
export type StrategySample = {
  id: string;
  title: string;
  category: string;
  period: string;
  description: string;
  detail: string;
  symbol: string;
  tone: "orange" | "blue" | "purple";
  history: readonly number[];
};

// 모든 가격과 차트는 고정된 UI 샘플입니다. 현재 시세·수익률·검증 성과로 사용하지 않습니다.
const upward = [
  14, 23, 19, 26, 24, 35, 39, 31, 37, 46, 42, 48, 44, 58, 61, 55, 63, 70,
];
const upwardGentle = [
  22, 28, 26, 29, 34, 30, 33, 40, 37, 42, 46, 42, 48, 51, 48, 56, 54, 60,
];
const downward = [
  68, 63, 66, 56, 57, 52, 58, 47, 43, 46, 41, 39, 44, 33, 36, 28, 29, 23,
];
const sideways = [
  40, 42, 39, 43, 41, 39, 42, 38, 40, 41, 37, 39, 40, 38, 39, 36, 37, 35,
];

export const marketGroups: MarketGroup[] = [
  {
    id: "volume",
    title: "거래대금순",
    description: "거래대금 상위 종목 예시",
    markets: [
      {
        symbol: "BTC",
        name: "비트코인",
        price: 98420000,
        change: 1.24,
        history: upward,
      },
      {
        symbol: "ETH",
        name: "이더리움",
        price: 3621000,
        change: 2.18,
        history: upwardGentle,
      },
      {
        symbol: "USDT",
        name: "테더",
        price: 1381,
        change: -0.07,
        history: sideways,
      },
      {
        symbol: "SOL",
        name: "솔라나",
        price: 182400,
        change: 3.46,
        history: upward,
      },
      {
        symbol: "XRP",
        name: "리플",
        price: 842.5,
        change: 0.82,
        history: upwardGentle,
      },
    ],
  },
  {
    id: "recent",
    title: "최근 상승 순",
    description: "최근 상승 종목 예시",
    markets: [
      {
        symbol: "WLD",
        name: "월드코인",
        price: 3215,
        change: 6.78,
        history: upward,
      },
      {
        symbol: "FET",
        name: "페치에이아이",
        price: 2048,
        change: 5.32,
        history: upwardGentle,
      },
      {
        symbol: "RENDER",
        name: "렌더토큰",
        price: 13560,
        change: 4.91,
        history: upward,
      },
      {
        symbol: "INJ",
        name: "인젝티브",
        price: 42810,
        change: 3.85,
        history: upwardGentle,
      },
      {
        symbol: "ARB",
        name: "아비트럼",
        price: 1965,
        change: 3.24,
        history: upward,
      },
    ],
  },
  {
    id: "gainers",
    title: "최근 상승률 순",
    description: "24시간 상승률 상위 예시",
    markets: [
      {
        symbol: "MEME",
        name: "밈코인",
        price: 18.42,
        change: 12.83,
        history: upwardGentle,
      },
      {
        symbol: "PEPE",
        name: "페페",
        price: 0.0142,
        change: 9.72,
        history: upward,
      },
      {
        symbol: "BONK",
        name: "봉크",
        price: 0.0364,
        change: 8.09,
        history: upwardGentle,
      },
      {
        symbol: "FLOKI",
        name: "플로키",
        price: 0.314,
        change: 7.15,
        history: upward,
      },
      {
        symbol: "WIF",
        name: "도그위프햇",
        price: 4285,
        change: 6.46,
        history: upwardGentle,
      },
    ],
  },
  {
    id: "losers",
    title: "최근 하락률 순",
    description: "24시간 하락률 상위 예시",
    markets: [
      {
        symbol: "OP",
        name: "옵티미즘",
        price: 2104,
        change: -5.21,
        history: downward,
      },
      {
        symbol: "ENS",
        name: "이더리움네임서비스",
        price: 29520,
        change: -4.88,
        history: downward,
      },
      {
        symbol: "APT",
        name: "앱토스",
        price: 10880,
        change: -4.35,
        history: downward,
      },
      {
        symbol: "SUI",
        name: "수이",
        price: 1324,
        change: -3.91,
        history: downward,
      },
      {
        symbol: "NEAR",
        name: "니어프로토콜",
        price: 6178,
        change: -3.67,
        history: downward,
      },
    ],
  },
];

// 전략 그래프는 배치 확인용 흐름이며, 미검증 수익률이나 이용자 수는 제공하지 않습니다.
export const strategies: StrategySample[] = [
  {
    id: "btc-trend",
    title: "BTC 추세추종",
    category: "추세추종",
    period: "중장기",
    symbol: "BTC",
    tone: "orange",
    description:
      "비트코인의 가격 추세를 관찰하고, 정해진 조건에 따라 매매 신호를 생성합니다.",
    detail:
      "단기와 장기 이동평균의 관계로 추세 변화를 확인하는 전략 예시입니다. 상세 조건과 실행 설정은 이후 전략 서비스와 연결할 예정입니다.",
    history: upward,
  },
  {
    id: "rsi-reversal",
    title: "RSI 반전 전략",
    category: "평균회귀",
    period: "단기",
    symbol: "RSI",
    tone: "blue",
    description:
      "과매수·과매도 구간에서 지표의 변화를 관찰하고 가격 반전 신호를 확인합니다.",
    detail:
      "RSI 지표가 지정 구간에서 복귀하는 시점을 관찰하는 전략 예시입니다. 실제 성과와 매매 가능 여부는 아직 제공하지 않습니다.",
    history: [32, 25, 29, 20, 35, 43, 33, 38, 45, 39, 48, 46, 56, 51, 60, 57],
  },
  {
    id: "alt-momentum",
    title: "알트코인 모멘텀",
    category: "모멘텀",
    period: "단기",
    symbol: "ALT",
    tone: "purple",
    description:
      "여러 자산의 가격 흐름과 거래량을 살펴보고, 모멘텀의 변화를 추적합니다.",
    detail:
      "가격 변화와 거래량으로 시장 흐름을 관찰하는 전략 예시입니다. 현재 화면의 그래프는 UI 표현용 데이터이며 백테스트 결과가 아닙니다.",
    history: upwardGentle,
  },
];

// 가격의 소수 자릿수를 종목에 맞춰 유지하고, 작은 코인의 가격이 0원으로 보이지 않게 합니다.
export function formatMarketPrice(price: number) {
  return price.toLocaleString("ko-KR", {
    maximumFractionDigits: price < 1 ? 6 : price < 1000 ? 2 : 0,
  });
}
