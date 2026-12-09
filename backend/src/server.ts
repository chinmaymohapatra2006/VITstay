import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`VITStay Backend API listening on http://localhost:${env.port}`);
  console.log(`Environment: ${env.nodeEnv} | CORS Origin: ${env.corsOrigin}`);
});

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `[VITStay] Port ${env.port} is already in use. Stop the existing process or update PORT in backend/.env.`
    );
    process.exit(1);
  }
  throw err;
});

function shutdown(signal: string) {
  console.log(`[VITStay] Received ${signal}, shutting down HTTP server gracefully...`);
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => {
    process.exit(0);
  }, 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
