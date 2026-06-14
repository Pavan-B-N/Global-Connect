import 'express-async-errors';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import config from './config';
import { connectDatabase } from './connections/database';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { s2sGuard } from './middleware/s2sGuard';
import routes from './routes';

async function startServer(): Promise<void> {
  await connectDatabase();

  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/health', (_req, res) => {
    res.status(200).json({
      service: config.serviceName,
      status: 'healthy',
      timestamp: new Date().toISOString()
    });
  });

  app.use(s2sGuard);
  app.use('/api/profiles', routes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log('profile-service running on ' + config.port);
  });
}

startServer().catch((error: Error) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start profile-service:', error.message);
  process.exit(1);
});
