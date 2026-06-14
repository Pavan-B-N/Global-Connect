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
  serviceName: 'storage-service',
  port: registry['storage-service'].port,
  s2sToken: {
    secret: process.env.S2S_SECRET!,
  },
  uploadsDir: process.env.UPLOADS_DIR ?? 'uploads',
};

export default config;
