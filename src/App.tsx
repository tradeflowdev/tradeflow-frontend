import { useEffect, useState } from "react";
import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import Hero from "./components/home/Hero";
import Markets from "./components/home/Markets";
import Overview from "./components/home/Overview";
import Strategies from "./components/home/Strategies";
import StartBanner from "./components/home/StartBanner";
import PreviewDialog from "./components/ui/PreviewDialog";
import type { DialogState } from "./components/ui/PreviewDialog";
import Landing from "./components/landing/Landing";
import Settings from "./components/settings/Settings";
import Balances from "./components/balances/Balances";
import SignalEvaluation from "./components/signals/SignalEvaluation";

// 첫 방문은 소개 장면으로 시작하고 기존 홈은 /home에서 계속 확인합니다.
export default function App() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const change = () => setPath(window.location.pathname);
    window.addEventListener("popstate", change);
    return () => window.removeEventListener("popstate", change);
  }, []);
  return ["/home", "/home/settings", "/home/balances", "/home/signals"].includes(path) ? <HomePage path={path} /> : <Landing />;
}

// 기존 홈의 섹션과 인증 미리보기는 유지합니다.
function HomePage({ path }: { path: string }) {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const showStart = () => setDialog({ kind: "signup" });

  return (
    <div id="top">
      <a className="skip-link" href="#main-content">
        본문 바로가기
      </a>
      <Header onAction={(kind) => setDialog({ kind })} />
      <main id="main-content">
        {path === "/home/settings" ? <Settings onLogin={() => setDialog({ kind: "login" })} /> : path === "/home/balances" ? <Balances onLogin={() => setDialog({ kind: "login" })} /> : path === "/home/signals" ? <SignalEvaluation /> : <>
        <Hero onStart={showStart} />
        <Markets onViewAll={() => setDialog({ kind: "market" })} />
        <Overview />
        <Strategies
          onDetail={(strategy) => setDialog({ kind: "strategy", strategy })}
        />
        <StartBanner onStart={showStart} />
        </>}
      </main>
      <Footer onAction={(kind) => setDialog({ kind })} />
      <PreviewDialog
        dialog={dialog}
        onClose={() => setDialog(null)}
        onChange={setDialog}
      />
    </div>
  );
}
