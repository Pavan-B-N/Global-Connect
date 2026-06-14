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

const config = {
  serviceName: 'profile-service',
  port: registry['profile-service'].port,
  mongodb: {
    uri: process.env.MONGODB_URI!,
  },
  s2sToken: {
    secret: process.env.S2S_SECRET!,
  },
  services: {
    storage: resolveService('storage-service'),
    storagePublic: `${resolveService('api-gateway')}/api/storage/public`,
  },
};

export default config;
