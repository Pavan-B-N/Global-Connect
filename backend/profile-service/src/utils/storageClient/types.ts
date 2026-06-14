import { Readable } from 'stream';

export interface FileMetadata {
  originalName: string;
  filename: string;
  mimetype: string;
  size: number;
  folder: string;
  subfolder: string;
  path: string;
}

export interface MoveResult {
  from: string;
  to: string;
  success: boolean;
  error?: string;
}

export interface UploadInput {
  originalName: string;
  mimetype: string;
  buffer: Buffer;
}

export interface StorageService {
  upload(folder: string, subfolder: string, files: UploadInput[]): Promise<FileMetadata[]>;
  move(from: string, to: string): Promise<void>;
  moveBatch(moves: Array<{ from: string; to: string }>): Promise<MoveResult[]>;
  deleteFile(filePath: string): Promise<void>;
  getFileStream(filePath: string): Promise<Readable>;
  getPublicUrl(filePath: string): string;
}
