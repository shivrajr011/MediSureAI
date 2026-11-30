import express from 'express';
import { handleSRLMQuery, handleSRLMDebugQuery } from '../controllers/srlmController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/', handleSRLMQuery);
router.post('/debug', handleSRLMDebugQuery);

export default router;
