import express from 'express';
import { handleQuery, handleDebugQuery } from '../controllers/queryController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/', handleQuery);
router.post('/debug', handleDebugQuery);

export default router;
