import 'express-async-errors';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createServer } from 'http';
import config from './config';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { jwtAuth } from './middleware/jwtAuth';
import proxyRoutes from './routes/proxy';
import { SocketManager } from './utils/socket/SocketManager';

async function startServer(): Promise<void> {
  const app = express();
  app.use(helmet());
  app.use(cors());
  // Skip JSON body parsing for multipart requests (file uploads need raw stream)
  app.use((req, res, next) => {
    const ct = req.headers['content-type'] || '';
    if (ct.includes('multipart/form-data')) return next();
    express.json({ limit: '2mb' })(req, res, next);
  });

  app.get('/health', (_req, res) => {
    res.status(200).json({
      service: config.serviceName,
      status: 'healthy',
      timestamp: new Date().toISOString()
    });
  });

  app.post('/internal/broadcast', (req, res) => {
    const { room, event, payload } = req.body as {
      room?: string;
      event?: string;
      payload?: unknown;
    };

    if (!room || !event) {
      res.status(400).json({ success: false, message: 'room and event are required' });
      return;
    }

    socketManager.io.to(room).emit(event, payload ?? {});
    res.status(200).json({ success: true });
  });

  app.use(jwtAuth);
  app.use('/api', proxyRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  const server = createServer(app);
  const socketManager = new SocketManager(server);
  await socketManager.initialize();

  server.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(`api-gateway running on ${config.port}`);
  });
}

startServer().catch((error: Error) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start api-gateway:', error.message);
  process.exit(1);
});
