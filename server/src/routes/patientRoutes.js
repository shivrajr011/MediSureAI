import express from 'express';
import {
  getProfile,
  createOrUpdateProfile,
  getMyRecords,
  getMyBilling,
  payBilling,
  getReceipt,
  getTimeline,
  formularySearch,
  chat,
} from '../controllers/patientController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.use(authorize('PATIENT', 'ADMIN'));

// Timeline & Formulary
router.get('/timeline', getTimeline);
router.get('/formulary-search', formularySearch);

// Profile
router.route('/profile')
  .get(getProfile)
  .post(createOrUpdateProfile);

// Records
router.get('/records', getMyRecords);

// Billing & Receipts
router.get('/billing', getMyBilling);
router.post('/billing/:id/pay', payBilling);
router.get('/billing/:id/receipt', getReceipt);

// Patient AI Chat
router.post('/chat', chat);

export default router;
