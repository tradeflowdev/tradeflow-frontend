import Logo from "../ui/Logo";
import type { HeaderAction } from "./Header";
import "./Footer.css";

// 운영 서비스로 오해하지 않도록 페이지의 샘플 범위를 푸터에도 표시합니다.
export default function Footer({
  onAction,
}: {
  onAction: (action: HeaderAction) => void;
}) {
  return (
    <footer className="container site-footer">
      <div className="footer-brand">
        <a href="#top" aria-label="TradeFlow 홈으로">
          <Logo compact />
        </a>
        <span>개발과 학습을 위한 서비스 미리보기</span>
      </div>
      <div className="footer-links">
        <button onClick={() => onAction("help")}>이용 가이드</button>
        <span>© {new Date().getFullYear()} TradeFlow</span>
      </div>
    </footer>
  );
}
