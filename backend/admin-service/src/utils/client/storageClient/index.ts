import { CircuitBreaker } from '../../circuitbreaker/CircuitBreaker';
import { LocalStorageClient } from './LocalStorageClient';
import { StorageService } from './types';

export type { FileMetadata, MoveResult, StorageService, UploadInput } from './types';

export const storageClient: StorageService = new LocalStorageClient(new CircuitBreaker('storage-service', 5, 30000));
