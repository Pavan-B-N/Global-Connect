import path from 'path';
import fs from 'fs';
import config from '../../config';
import { NotFoundError, ValidationError } from '../../middleware/errors';

const uploadsRoot = path.resolve(config.uploadsDir);

function safePath(...segments: string[]): string {
  const resolved = path.resolve(config.uploadsDir, ...segments);
  if (!resolved.startsWith(uploadsRoot)) throw new ValidationError('Invalid path');
  return resolved;
}

class StorageHandler {
  async uploadFiles(folder: string, subfolder: string, files: any[]): Promise<any[]> {
    return (files || []).map((f: any) => ({
      originalName: f.originalname,
      filename: f.filename,
      mimetype: f.mimetype,
      size: f.size,
      folder,
      subfolder,
      path: subfolder ? `${folder}/${subfolder}/${f.filename}` : `${folder}/${f.filename}`,
    }));
  }

  moveFile(from: string, to: string): { path: string } {
    if (!from || !to) throw new ValidationError('from and to are required');
    const srcPath = safePath(from);
    const destPath = safePath(to);
    if (!fs.existsSync(srcPath)) throw new NotFoundError('Source file');
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.renameSync(srcPath, destPath);
    return { path: to };
  }

  moveBatch(moves: Array<{ from: string; to: string }>): Array<{ from: string; to: string; success: boolean; error?: string }> {
    if (!Array.isArray(moves) || moves.length === 0) throw new ValidationError('moves array is required');
    const results: Array<{ from: string; to: string; success: boolean; error?: string }> = [];
    for (const m of moves) {
      try {
        const srcPath = safePath(m.from);
        const destPath = safePath(m.to);
        if (!fs.existsSync(srcPath)) { results.push({ from: m.from, to: m.to, success: false, error: 'Source not found' }); continue; }
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.renameSync(srcPath, destPath);
        results.push({ from: m.from, to: m.to, success: true });
      } catch (err: any) {
        results.push({ from: m.from, to: m.to, success: false, error: err.message || 'Unknown error' });
      }
    }
    return results;
  }

  deleteFile(folder: string, arg1: string, arg2?: string): { deleted: boolean } {
    const filePath = arg2 ? safePath(folder, arg1, arg2) : safePath(folder, arg1);
    if (!fs.existsSync(filePath)) throw new NotFoundError('File');
    fs.unlinkSync(filePath);
    return { deleted: true };
  }

  resolveFilePath(folder: string, arg1: string, arg2?: string): string {
    const filePath = arg2 ? safePath(folder, arg1, arg2) : safePath(folder, arg1);
    if (!fs.existsSync(filePath)) throw new NotFoundError('File');
    return filePath;
  }
}

export default new StorageHandler();
