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

const config = {
  serviceName: 'auth-service',
  port: registry['auth-service'].port,
  mongodb: {
    uri: process.env.MONGODB_URI!,
  },
  jwt: {
    secret: process.env.JWT_SECRET!,
    expiresIn: process.env.JWT_EXPIRES_IN ?? '8h',
  },
};

export default config;
