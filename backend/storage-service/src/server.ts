import 'express-async-errors';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import path from 'path';
import config from './config';
import { s2sGuard } from './middleware/s2sGuard';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import routes from './routes';

async function startServer(): Promise<void> {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/health', (_req, res) => {
    res.status(200).json({
      service: config.serviceName,
      status: 'healthy',
      timestamp: new Date().toISOString(),
    });
  });

  // Public: serve files with cross-origin headers (so frontends can <img src> them)
  app.use('/public', (_req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  }, express.static(path.resolve(config.uploadsDir)));

  // Internal routes (s2s only)
  app.use(s2sGuard);
  app.use('/api/storage', routes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  app.listen(config.port, () => {
    console.log(`storage-service running on ${config.port}`);
  });
}

startServer().catch((error: Error) => {
  console.error('Failed to start storage-service:', error.message);
  process.exit(1);
});
