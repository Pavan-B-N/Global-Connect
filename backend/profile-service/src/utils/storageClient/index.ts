import { LocalStorageClient } from './LocalStorageClient';
import { StorageService } from './types';

export type { FileMetadata, MoveResult, StorageService, UploadInput } from './types';

export const storageClient: StorageService = new LocalStorageClient();
