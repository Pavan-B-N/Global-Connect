import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import config from '../../config';

export class SocketManager {
  public readonly io: SocketIOServer;
  private pubClient: Redis | null;
  private subClient: Redis | null;

  constructor(server: HttpServer) {
    this.io = new SocketIOServer(server, {
      cors: { origin: '*' }
    });

    const redisOptions = {
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password || undefined,
      tls: config.redis.tls ? {} : undefined
    };

    if (config.redis.enabled) {
      this.pubClient = new Redis({
        ...redisOptions,
        maxRetriesPerRequest: null,
        enableOfflineQueue: false
      });
      this.subClient = new Redis({
        ...redisOptions,
        maxRetriesPerRequest: null,
        enableOfflineQueue: false
      });

      this.pubClient.on('error', (error) => {
        // eslint-disable-next-line no-console
        console.warn('Redis pub client warning:', error.message);
      });
      this.subClient.on('error', (error) => {
        // eslint-disable-next-line no-console
        console.warn('Redis sub client warning:', error.message);
      });
    } else {
      this.pubClient = null;
      this.subClient = null;
    }
  }

  async initialize(): Promise<void> {
    if (this.pubClient && this.subClient) {
      this.io.adapter(createAdapter(this.pubClient, this.subClient));
    }

    this.io.on('connection', (socket) => {
      const { role, id } = socket.handshake.query;
      if (role && id) {
        socket.join(`${role}:${id}`);
      }

      socket.on('join-room', (room: string) => {
        if (room) {
          socket.join(room);
        }
      });
    });
  }

  async close(): Promise<void> {
    if (this.pubClient) {
      await this.pubClient.quit();
    }
    if (this.subClient) {
      await this.subClient.quit();
    }
    this.io.close();
  }
}
