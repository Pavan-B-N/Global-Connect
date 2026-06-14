import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config();

const registry = JSON.parse(
  fs.readFileSync(
    process.env.SERVICE_REGISTRY_PATH || path.resolve(process.cwd(), '..', 'service-registry.json'),
    'utf-8'
  )
);
const resolveService = (name: string) => `http://${registry[name].host}:${registry[name].port}`;

function toBool(value: string | undefined, fallback = false): boolean {
  if (value === undefined) {
    return fallback;
  }
  return value === 'true';
}

const config = {
  serviceName: 'api-gateway',
  port: registry['api-gateway'].port,
  jwtSecret: process.env.JWT_SECRET!,
  s2sToken: {
    secret: process.env.S2S_SECRET!,
  },
  services: {
    auth: resolveService('auth-service'),
    profile: resolveService('profile-service'),
    job: resolveService('job-service'),
    connect: resolveService('connect-service'),
    admin: resolveService('admin-service'),
    storage: resolveService('storage-service'),
    ats: resolveService('ats-service'),
  },
  redis: {
    enabled: toBool(process.env.REDIS_ENABLED, false),
    host: process.env.REDIS_HOST ?? '127.0.0.1',
    port: Number(process.env.REDIS_PORT ?? 6379),
    password: process.env.REDIS_PASSWORD ?? '',
    tls: toBool(process.env.REDIS_TLS, false),
  },
};

export default config;
