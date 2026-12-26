import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 개발(vite dev)·미리보기(vite preview) 때 /api 와 /uploads 를 API 서버로 넘겨 줍니다.
// 배포(docker) 때는 nginx 가 같은 일을 합니다.
const target = process.env.API_URL || 'http://localhost:3000';
const proxy = { '/api': { target }, '/uploads': { target } };

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy },
  preview: { port: 4173, proxy },
});
