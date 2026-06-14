import axios, { AxiosInstance } from 'axios';
import FormData from 'form-data';
import { Readable } from 'stream';
import config from '../../../config';
import { CircuitBreaker } from '../../circuitbreaker/CircuitBreaker';
import { FileMetadata, MoveResult, StorageService, UploadInput } from './types';

export class LocalStorageClient implements StorageService {
  private http: AxiosInstance;

  constructor(private cb: CircuitBreaker) {
    this.http = axios.create({
      baseURL: config.services.storage,
      timeout: 30000,
      headers: { 'x-internal-key': config.s2sToken.secret },
    });
  }

  async upload(folder: string, subfolder: string, files: UploadInput[]): Promise<FileMetadata[]> {
    return this.cb.execute(async () => {
      const form = new FormData();
      for (const f of files) {
        form.append('files', f.buffer, { filename: f.originalName, contentType: f.mimetype });
      }
      const url = subfolder
        ? `/api/storage/upload/${folder}/${subfolder}`
        : `/api/storage/upload/${folder}`;
      const { data } = await this.http.post(url, form, { headers: form.getHeaders() });
      return data.data;
    });
  }

  async move(from: string, to: string): Promise<void> {
    return this.cb.execute(async () => {
      await this.http.post('/api/storage/move', { from, to });
    });
  }

  async moveBatch(moves: Array<{ from: string; to: string }>): Promise<MoveResult[]> {
    return this.cb.execute(async () => {
      const { data } = await this.http.post('/api/storage/move-batch', { moves });
      return data.data;
    });
  }

  async deleteFile(filePath: string): Promise<void> {
    return this.cb.execute(async () => {
      await this.http.delete(`/api/storage/files/${filePath}`);
    });
  }

  async getFileStream(filePath: string): Promise<Readable> {
    return this.cb.execute(async () => {
      const { data } = await this.http.get(`/api/storage/files/${filePath}`, { responseType: 'stream' });
      return data as Readable;
    });
  }

  getPublicUrl(filePath: string): string {
    return `${config.services.storagePublic}/${filePath}`;
  }
}
