import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// React의 빠른 새로고침을 사용하고, 포트 충돌 시 조용히 다른 주소로 바뀌지 않게 합니다.
export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1", port: 5173, strictPort: true,
    // kind Identity의 port-forward(8000:8000)로 전달합니다.
    // 브라우저는 /auth로 요청하므로 Refresh Cookie의 경로와 출처를 유지합니다.
    proxy: { "/auth": { target: "http://127.0.0.1:8000", changeOrigin: false } },
  },
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
});
