import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import Logo from "../ui/Logo";
import AuthActions from "../auth/AuthActions";
import "./Header.css";
import { useAuth } from "../auth/AuthProvider";
import { goToHome, navigateTo } from "../../lib/navigation";

export type HeaderAction =
  "login" | "signup" | "automation" | "portfolio" | "pricing" | "help";
type HeaderProps = { onAction: (action: HeaderAction) => void };

// 메뉴 내용은 렌더링 로직과 나누어, 실제 화면이 추가될 때 이동 경로만 교체할 수 있습니다.
const navigation = [
  {
    label: "시장",
    items: [
      {
        label: "가상자산 시세",
        description: "지금의 시장 흐름을 한눈에",
        href: "#markets",
      },
      {
        label: "시장 순위",
        description: "거래대금과 상승·하락 종목",
        href: "#markets",
      },
    ],
  },
  {
    label: "전략",
    items: [
      {
        label: "전략 둘러보기",
        description: "나에게 맞는 전략 알아보기",
        href: "#strategies",
      },
      {
        label: "전략 신호 평가",
        description: "파라미터 선택과 완성 캔들 신호",
        href: "/home/signals",
      },
    ],
  },
  {
    label: "자동매매",
    items: [
      {
        label: "자동매매 시작하기",
        description: "전략과 실행 흐름 살펴보기",
        action: "automation",
      },
      {
        label: "모의투자",
        description: "가상 자금으로 먼저 경험하기",
        action: "automation",
      },
    ],
  },
  {
    label: "포트폴리오",
    items: [
      {
        label: "내 자산 현황",
        description: "Upbit 실전 계좌 잔고 조회",
        href: "/home/balances",
      },
      {
        label: "거래 내역",
        description: "주문부터 체결까지의 기록",
        action: "portfolio",
      },
    ],
  },
  {
    label: "요금제",
    items: [
      {
        label: "서비스 이용 안내",
        description: "TradeFlow의 제공 범위",
        action: "pricing",
      },
    ],
  },
  {
    label: "고객센터",
    items: [
      {
        label: "자주 묻는 질문",
        description: "시작하기 전에 궁금한 점",
        action: "help",
      },
      {
        label: "서비스 소개",
        description: "하나로 이어지는 거래 경험",
        href: "#features",
      },
    ],
  },
] as const;

export default function Header({ onAction }: HeaderProps) {
  const auth = useAuth();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  // 바깥 영역과 Escape 키로 메뉴를 닫아 마우스·키보드 사용자 모두 이동할 수 있게 합니다.
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  const closeMenus = () => {
    setOpenMenu(null);
    setMobileOpen(false);
  };

  return (
    <header className="site-header" ref={headerRef}>
      <div className="container header-inner">
        <a href="/home" onClick={event => { event.preventDefault(); goToHome(); }} className="brand-link" aria-label="TradeFlow 홈">
          {" "}
          <Logo />{" "}
        </a>
        <nav
          className={`main-nav ${mobileOpen ? "main-nav--open" : ""}`}
          aria-label="주 메뉴"
        >
          {navigation.map((menu, index) => (
            <div
              className="nav-group"
              key={menu.label}
              onMouseEnter={() => {
                if (window.matchMedia("(hover: hover)").matches)
                  setOpenMenu(menu.label);
              }}
              onMouseLeave={() => {
                if (window.matchMedia("(hover: hover)").matches)
                  setOpenMenu(null);
              }}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node))
                  setOpenMenu(null);
              }}
            >
              <button
                className={`nav-trigger ${openMenu === menu.label ? "nav-trigger--open" : ""}`}
                aria-expanded={openMenu === menu.label}
                aria-controls={`nav-panel-${index}`}
                onClick={() =>
                  setOpenMenu((current) =>
                    current === menu.label ? null : menu.label,
                  )
                }
              >
                {menu.label}
                <ChevronDown size={13} strokeWidth={2.2} />
              </button>
              <div
                className="nav-dropdown"
                id={`nav-panel-${index}`}
                hidden={openMenu !== menu.label}
              >
                <span className="dropdown-eyebrow">
                  TRADEFLOW · {menu.label}
                </span>
                {menu.items.map((item) =>
                  "href" in item ? (
                    <a key={item.label} href={item.href} onClick={event => {
                      if (item.href === "/home/balances" || item.href === "/home/signals") { event.preventDefault(); navigateTo(item.href); }
                      closeMenus();
                    }}>
                      <span>
                        <strong>{item.label}</strong>
                        <small>{item.description}</small>
                      </span>
                      <ArrowUpRight size={16} />
                    </a>
                  ) : (
                    <button
                      key={item.label}
                      onClick={() => {
                        onAction(item.action);
                        closeMenus();
                      }}
                    >
                      <span>
                        <strong>{item.label}</strong>
                        <small>{item.description}</small>
                      </span>
                      <ArrowUpRight size={16} />
                    </button>
                  ),
                )}
              </div>
            </div>
          ))}
        </nav>
        <div className="header-actions">
          {auth.user && <a className="text-link" href="/home/settings" onClick={event => {
            event.preventDefault();
            if (window.location.pathname !== "/home/settings") {
              window.history.pushState(null, "", "/home/settings");
              window.dispatchEvent(new PopStateEvent("popstate"));
              window.scrollTo({ top: 0, behavior: "instant" });
            }
          }}>설정</a>}
          <AuthActions onLogin={() => onAction("login")} onSignup={() => onAction("signup")} />
          <button
            className="mobile-menu-toggle icon-button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "메뉴 닫기" : "메뉴 열기"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </div>
    </header>
  );
}
