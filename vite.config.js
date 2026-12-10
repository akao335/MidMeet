import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { handleSearch } from './server/requestHandler.js';

// so /api/search also works with npm run dev
function api() {
  return {
    name: 'api',
    configureServer(server) {
      server.middlewares.use('/api/search', (req, res) => {
        let body = '';
        req.on('data', (chunk) => (body += chunk));
        req.on('end', async () => {
          const result = await handleSearch(req.method, body);
          res.statusCode = result.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result.body));
        });
      });
    },
  };
}

export default defineConfig({ plugins: [react(), api()] });
