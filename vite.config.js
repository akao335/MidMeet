import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { handleSearch, handleSuggest } from './server/requestHandler.js';

// so /api/search and /api/suggest also work with npm run dev
function api() {
  const route = (handle) => (req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', async () => {
      const result = await handle(req.method, body);
      res.statusCode = result.status;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(result.body));
    });
  };
  return {
    name: 'api',
    configureServer(server) {
      server.middlewares.use('/api/search', route(handleSearch));
      server.middlewares.use('/api/suggest', route(handleSuggest));
    },
  };
}

export default defineConfig({ plugins: [react(), api()] });
