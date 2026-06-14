import { Router, Response } from 'express';
import { upload } from '../middleware/upload';
import storageHandler from '../utils/handler/StorageHandler';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, service: 'storage-service' });
});

router.post('/upload/:folder/:subfolder?', upload.array('files', 20), async (req: any, res: Response) => {
  const data = await storageHandler.uploadFiles(req.params.folder, req.params.subfolder || '', req.files || []);
  res.status(201).json({ success: true, data });
});

router.post('/move', (req, res) => {
  const data = storageHandler.moveFile(req.body.from, req.body.to);
  res.json({ success: true, data });
});

router.post('/move-batch', (req, res) => {
  const data = storageHandler.moveBatch(req.body.moves);
  res.json({ success: true, data });
});

router.delete('/files/:folder/:arg1/:arg2?', (req, res) => {
  const data = storageHandler.deleteFile(req.params.folder, req.params.arg1, req.params.arg2);
  res.json({ success: true, data });
});

router.get('/files/:folder/:arg1/:arg2?', (req, res) => {
  const filePath = storageHandler.resolveFilePath(req.params.folder, req.params.arg1, req.params.arg2);
  res.sendFile(filePath);
});

export default router;
