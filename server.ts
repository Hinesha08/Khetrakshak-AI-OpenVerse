import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { env } from './server/src/config/env';
import { closeStorage, initStorage } from './server/src/config/store';
import { createApp } from './server/src/app';

async function startServer() {
  const storageMode = await initStorage();
  const app = createApp();

  if (env.nodeEnv !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(
      `Khetrakshak AI server listening on http://localhost:${env.port} (storage=${storageMode})`
    );
  });

  const shutdown = () => {
    server.close(() => {
      closeStorage()
        .catch(() => {})
        .finally(() => process.exit(0));
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
