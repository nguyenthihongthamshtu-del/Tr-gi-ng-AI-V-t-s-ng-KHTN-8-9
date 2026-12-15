import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createApiApp } from './server/app.ts';

async function startServer() {
  const app = createApiApp();
  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          ws: { server: httpServer },
        },
        appType: 'spa',
      })
    );
    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite middleware:', err);
    });
    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const resolvePort = (): number => {
    const portFlagIdx = process.argv.indexOf('--port');
    if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
      const cliPort = Number(process.argv[portFlagIdx + 1]);
      if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
    }
    const envPort = Number(process.env.PORT);
    if (!isProd && envPort === Number(process.env.NGINX_PORT)) {
      return Number(process.env.DEFAULT_APP_PORT) || 3000;
    }
    return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
  };

  const port = resolvePort();
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
