import express from 'express';
import {
  getProfile,
  createOrUpdateProfile,
  getMyPatients,
  lookupPatientByMrn,
  getPatientHistory,
  createMedicalRecord,
  getMyRecords,
  getMedicalRecord,
  updateMedicalRecord,
  deleteMedicalRecord,
  createBilling,
  getMyBilling,
} from '../controllers/doctorController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.use(authorize('DOCTOR', 'ADMIN'));

// Profile
router.route('/profile')
  .get(getProfile)
  .post(createOrUpdateProfile);

// Patients
router.get('/patients', getMyPatients);
router.get('/patients/lookup', lookupPatientByMrn);
router.get('/patients/:userId/records', getPatientHistory);

// Records
router.route('/records')
  .get(getMyRecords)
  .post(createMedicalRecord);

router.route('/records/:id')
  .get(getMedicalRecord)
  .put(updateMedicalRecord)
  .delete(deleteMedicalRecord);

// Billing
router.route('/billing')
  .get(getMyBilling)
  .post(createBilling);

export default router;
