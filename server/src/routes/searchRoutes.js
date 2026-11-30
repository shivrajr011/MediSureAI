import express from 'express';
import {
  semanticSearch,
  generateEmbeddings,
  indexStats,
  clearIndex,
} from '../controllers/searchController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/', semanticSearch);
router.post('/embeddings/generate', generateEmbeddings);
router.get('/index/stats', indexStats);
router.delete('/index/clear', authorize('ADMIN'), clearIndex);

export default router;
