import express from 'express';
import {
  uploadDocuments,
  getAllDocuments,
  getCompletedDocuments,
  getDocument,
  deleteDocument,
  clearSession,
} from '../controllers/documentController.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

router.use(protect);

router.post('/upload', upload.array('files', 10), uploadDocuments);
router.get('/', getAllDocuments);
router.get('/completed', getCompletedDocuments);
router.delete('/clear', clearSession);
router.route('/:id')
  .get(getDocument)
  .delete(deleteDocument);

export default router;
