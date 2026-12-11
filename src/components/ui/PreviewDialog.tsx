import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  LockKeyhole,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import type { MouseEvent } from "react";
import type { HeaderAction } from "../layout/Header";
import type { StrategySample } from "../../data/home";
import { marketGroups, formatMarketPrice } from "../../data/home";
import AuthForm from "../auth/AuthForm";
import CoinIcon from "./CoinIcon";
import Sparkline from "./Sparkline";
import "./PreviewDialog.css";

export type DialogState =
  | { kind: HeaderAction | "market"; username?: string }
  | { kind: "strategy"; strategy: StrategySample };
type PreviewDialogProps = {
  dialog: DialogState | null;
  onClose: () => void;
  onChange: (dialog: DialogState) => void;
};

// 네이티브 dialog를 사용해 포커스 제한·Escape·이전 버튼으로의 포커스 복귀를 제공합니다.
export default function PreviewDialog({
  dialog,
  onClose,
  onChange,
}: PreviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    const element = dialogRef.current;
    if (dialog && !element?.open) element?.showModal();
    if (!dialog && element?.open) element.close();
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [dialog]);

  // 모달 내부의 여백을 눌렀을 때는 유지하고, 바깥 배경을 클릭했을 때만 닫습니다.
  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (pending || event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      onClose();
  };
  const title =
    dialog?.kind === "strategy"
      ? dialog.strategy.title
      : dialog?.kind === "login"
        ? "다시 만나 반가워요"
        : dialog?.kind === "signup"
          ? "새로운 흐름의 시작"
          : dialog?.kind === "market"
            ? "가상자산 시세 미리보기"
            : dialog?.kind === "automation"
              ? "자동매매, 차근차근 시작하기"
              : dialog?.kind === "portfolio"
                ? "하나로 연결되는 내 자산"
                : dialog?.kind === "pricing"
                  ? "서비스 이용 안내"
                  : "TradeFlow 이용 가이드";

  return (
    <dialog
      ref={dialogRef}
      className={`preview-dialog ${dialog?.kind === "market" ? "preview-dialog--market" : ""}`}
      aria-labelledby="preview-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      onClose={onClose}
      onClick={closeOnBackdrop}
    >
      {dialog && (
        <>
          <button
            className="icon-button dialog-close"
            onClick={onClose}
            disabled={pending}
            aria-label="창 닫기"
          >
            <X size={20} />
          </button>
          <span className="dialog-eyebrow">{dialog.kind === "login" || dialog.kind === "signup" ? "TRADEFLOW · ACCOUNT" : "TRADEFLOW · PREVIEW"}</span>
          <h2 id="preview-dialog-title">{title}</h2>
          {dialog.kind === "strategy" ? (
            <StrategyPreview strategy={dialog.strategy} />
          ) : dialog.kind === "market" ? (
            <MarketPreview />
          ) : dialog.kind === "login" || dialog.kind === "signup" ? (
            <AuthForm
              key={dialog.kind}
              signup={dialog.kind === "signup"}
              initialUsername={dialog.username}
              onChange={onChange}
              onSuccess={onClose}
              onPendingChange={setPending}
            />
          ) : (
            <InformationPreview kind={dialog.kind} onChange={onChange} />
          )}
        </>
      )}
    </dialog>
  );
}

function StrategyPreview({ strategy }: { strategy: StrategySample }) {
  return (
    <div className="strategy-preview">
      <div className="dialog-tags">
        <span>{strategy.category}</span>
        <span>{strategy.period}</span>
        <span>전략 예시</span>
      </div>
      <p className="dialog-description">{strategy.detail}</p>
      <div className="dialog-strategy-chart">
        <Sparkline
          values={strategy.history}
          tone="blue"
          area
          label="전략 UI 설명을 위한 예시 그래프"
        />
        <span>실제 성과가 아닌 예시 그래프</span>
      </div>
      <div className="dialog-performance">
        <span>검증된 성과 데이터</span>
        <strong>아직 제공되지 않습니다</strong>
      </div>
      <p className="preview-notice">
        <ShieldCheck size={16} />
        현재는 전략 소개 화면이며, 주문이나 자동매매는 실행되지 않습니다.
      </p>
    </div>
  );
}

// 전체 시세 보기의 검색은 로컬 샘플 목록만 필터링합니다.
function MarketPreview() {
  const [query, setQuery] = useState("");
  const markets = marketGroups
    .flatMap((group) => group.markets)
    .filter((market) =>
      `${market.symbol} ${market.name}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    );
  return (
    <div className="market-preview">
      <p className="dialog-description">
        원화 마켓의 화면 예시입니다. 실제 시세와 연동되어 있지 않습니다.
      </p>
      <label className="market-search">
        <Search size={17} />
        <input
          aria-label="코인 이름 또는 심볼 검색"
          placeholder="코인 이름 또는 심볼 검색"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div className="dialog-market-scroll">
        <table className="dialog-market-table">
          <caption className="sr-only">검색 가능한 가상자산 샘플 시세</caption>
          <thead>
            <tr>
              <th>종목</th>
              <th>현재가 (원)</th>
              <th>변동률 (24H)</th>
              <th>예시 흐름</th>
            </tr>
          </thead>
          <tbody>
            {markets.map((market) => (
              <tr key={market.symbol}>
                <td>
                  <span>
                    <CoinIcon symbol={market.symbol} />
                    <span>
                      <strong>{market.symbol}</strong>
                      <small>{market.name}</small>
                    </span>
                  </span>
                </td>
                <td>{formatMarketPrice(market.price)}</td>
                <td className={market.change >= 0 ? "text-up" : "text-down"}>
                  {market.change > 0 ? "+" : ""}
                  {market.change.toFixed(2)}%
                </td>
                <td>
                  <Sparkline
                    values={market.history}
                    tone={market.change >= 0 ? "green" : "red"}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {markets.length === 0 && (
          <p className="market-search-empty" role="status">
            검색 결과가 없습니다.
          </p>
        )}
      </div>
    </div>
  );
}

// 아직 연결하지 않은 서비스 메뉴는 실제 상태와 다음 이용 흐름을 설명합니다.
function InformationPreview({
  kind,
  onChange,
}: {
  kind: Exclude<HeaderAction, "login" | "signup">;
  onChange: PreviewDialogProps["onChange"];
}) {
  const content = {
    automation: {
      description:
        "전략 선택부터 실행 상태 확인까지, 하나의 흐름으로 관리합니다.",
      steps: [
        "전략의 원리와 설정을 확인합니다.",
        "모의계좌로 매매 흐름을 먼저 확인합니다.",
        "주문과 자산 반영 결과를 살펴봅니다.",
      ],
      note: "현재는 메인 홈페이지 UI 단계로, 실제 자동매매를 실행하지 않습니다.",
    },
    portfolio: {
      description: "자산과 포지션, 거래 기록을 함께 확인하는 공간입니다.",
      steps: [
        "모의계좌와 실계좌를 구분해 확인",
        "보유 자산과 포지션 요약",
        "주문·체결 기록과 손익 조회",
      ],
      note: "자산 조회 화면은 백엔드 연결 단계에서 추가할 예정입니다.",
    },
    pricing: {
      description:
        "TradeFlow는 개발·배포·운영 과정을 학습하기 위한 프로젝트입니다.",
      steps: [
        "현재 메인 홈페이지를 미리 볼 수 있습니다.",
        "표시된 시세와 지표는 샘플 데이터입니다.",
        "유료 요금제나 결제 기능은 제공하지 않습니다.",
      ],
      note: "과장된 성과나 검증되지 않은 수익을 약속하지 않습니다.",
    },
    help: {
      description: "TradeFlow를 처음 둘러보시나요? 아래 순서로 확인해 보세요.",
      steps: [
        "시장에서 종목별 가격과 흐름을 살펴보세요.",
        "전략 카드에서 원리와 소개를 확인하세요.",
        "시작하기에서 회원가입 화면을 미리 보세요.",
      ],
      note: "메인 UI 미리보기 단계입니다. 실제 서비스 이용 기능은 순차적으로 연결합니다.",
    },
  }[kind];
  return (
    <div className="information-preview">
      <p className="dialog-description">{content.description}</p>
      <ol>
        {content.steps.map((step, index) => (
          <li key={step}>
            <span>{index + 1}</span>
            {step}
          </li>
        ))}
      </ol>
      <p className="preview-notice">
        <LockKeyhole size={16} />
        {content.note}
      </p>
      <button
        className="button button--primary"
        onClick={() => onChange({ kind: "signup" })}
      >
        시작 화면 미리보기
        <ArrowRight size={15} />
      </button>
    </div>
  );
}
