import multer from 'multer';
import path from 'path';
import fs from 'fs';
import config from '../config';

const storage = multer.diskStorage({
  destination: (req: any, _file, cb) => {
    const folder = req.params.folder || 'general';
    const subFolder = req.params.subfolder || '';
    const parts = [config.uploadsDir, folder];
    if (subFolder) parts.push(subFolder);
    const dir = path.resolve(parts.join('/'));
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const unique = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    const ext = path.extname(file.originalname);
    cb(null, `${unique}${ext}`);
  },
});

const allowedMimes = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (allowedMimes.includes(file.mimetype)) cb(null, true);
    else cb(new Error('File type not allowed. Allowed: PDF, images, Word docs'));
  },
});
