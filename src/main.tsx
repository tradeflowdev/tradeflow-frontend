import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { AuthProvider } from "./components/auth/AuthProvider";
import "./styles/global.css";

// 개발 중 잠재적인 부수 효과를 확인할 수 있도록 StrictMode에서 앱을 시작합니다.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider><App /></AuthProvider>
  </StrictMode>,
);
