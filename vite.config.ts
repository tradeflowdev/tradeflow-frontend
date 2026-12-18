import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// React의 빠른 새로고침을 사용하고, 포트 충돌 시 조용히 다른 주소로 바뀌지 않게 합니다.
export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1", port: 5173, strictPort: true,
    // kind Identity의 port-forward(8000:8000)로 전달합니다.
    // 브라우저는 /auth로 요청하므로 Refresh Cookie의 경로와 출처를 유지합니다.
    proxy: {
      "/auth": { target: "http://127.0.0.1:8000", changeOrigin: false },
      // 실전 Asset의 로컬 port-forward로 전달하며 내부 서비스 API는 공개하지 않습니다.
      "/assets/live": { target: "http://127.0.0.1:8001", changeOrigin: false },
      // 공개 지표 평가/시장 조회만 연결하며 내부 서비스 API는 노출하지 않습니다.
      "/signals": { target: "http://127.0.0.1:8002", changeOrigin: false },
      "/market-data": { target: "http://127.0.0.1:8002", changeOrigin: false },
    },
  },
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
});
