import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Ca pe Vercel: /i/<token> deschide pagina invitației din public/invitatie.
const invitatie = {
  name: 'invitatie',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/i\/[^/]+$/.test((req.url || '').split('?')[0])) req.url = /[?&]culori=masline/.test(req.url) ? '/invitatie/masline.html' : '/invitatie/index.html';
      next();
    });
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), invitatie],
  server: { proxy: { '/api': 'http://localhost:3001' } },
});
