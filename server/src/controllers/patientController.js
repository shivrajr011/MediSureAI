import { Patient } from '../models/Patient.js';
import { MedicalRecord } from '../models/MedicalRecord.js';
import { Billing } from '../models/Billing.js';
import { Receipt } from '../models/Receipt.js';
import { Document } from '../models/Document.js';
import { processAgentQuery } from '../services/ai/agentOrchestrator.js';
import { searchFormulary as formularySearchService } from '../services/ai/formularyService.js';
import { vectorStoreService } from '../services/ai/vectorStoreService.js';

const getOrCreatePatient = async (userId) => {
  let patient = await Patient.findOne({ user: userId });
  if (!patient) {
    patient = await Patient.create({
      user: userId,
      name: 'Patient User',
    });
  }
  return patient;
};

// Profile
export const getProfile = async (req, res) => {
  try {
    const patient = await getOrCreatePatient(req.user._id);
    return res.status(200).json({
      id: patient._id,
      userId: req.user._id,
      medicalRecordNumber: patient.medicalRecordNumber,
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const createOrUpdateProfile = async (req, res) => {
  try {
    const { name, age, gender } = req.body;
    let patient = await Patient.findOne({ user: req.user._id });

    if (!patient) {
      patient = new Patient({ user: req.user._id, name, age, gender });
    } else {
      if (name) patient.name = name;
      if (age !== undefined) patient.age = age;
      if (gender) patient.gender = gender;
    }

    await patient.save();
    return res.status(200).json({
      id: patient._id,
      userId: req.user._id,
      medicalRecordNumber: patient.medicalRecordNumber,
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Records
export const getMyRecords = async (req, res) => {
  try {
    const patient = await getOrCreatePatient(req.user._id);
    const records = await MedicalRecord.find({ patient: patient._id })
      .populate('doctor', 'name specialization')
      .sort({ createdAt: -1 });

    return res.status(200).json(
      records.map((r) => ({
        id: r._id,
        patientId: patient._id,
        patientName: patient.name,
        patientMrn: patient.medicalRecordNumber,
        doctorId: r.doctor?._id,
        doctorName: r.doctor?.name,
        diagnosis: r.diagnosis,
        treatmentPlan: r.treatmentPlan,
        drugs: r.drugs || [],
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      }))
    );
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Billing & Payments
export const getMyBilling = async (req, res) => {
  try {
    const patient = await getOrCreatePatient(req.user._id);
    const bills = await Billing.find({ patient: patient._id }).sort({ createdAt: -1 });

    return res.status(200).json(
      bills.map((b) => ({
        id: b._id,
        patientId: patient._id,
        patientName: patient.name,
        recordId: b.record,
        totalCost: b.totalCost,
        description: b.description,
        status: b.status,
        paymentMethod: b.paymentMethod,
        paidAt: b.paidAt,
        createdAt: b.createdAt,
      }))
    );
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const payBilling = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentMethod = 'CREDIT_CARD' } = req.body;
    const patient = await getOrCreatePatient(req.user._id);

    const bill = await Billing.findOne({ _id: id, patient: patient._id });
    if (!bill) return res.status(404).json({ message: 'Billing record not found' });

    if (bill.status === 'PAID') {
      return res.status(200).json(bill);
    }

    bill.status = 'PAID';
    bill.paymentMethod = paymentMethod;
    bill.paidAt = new Date();
    await bill.save();

    // Create or retrieve Receipt
    let receipt = await Receipt.findOne({ billing: bill._id });
    if (!receipt) {
      receipt = await Receipt.create({
        billing: bill._id,
        paymentMethod,
        amount: bill.totalCost,
        patientName: patient.name,
        description: bill.description || 'Medical consultation & hospital services',
        issuedAt: new Date(),
      });
    }

    return res.status(200).json({
      id: bill._id,
      patientId: patient._id,
      patientName: patient.name,
      recordId: bill.record,
      totalCost: bill.totalCost,
      description: bill.description,
      status: bill.status,
      paymentMethod: bill.paymentMethod,
      paidAt: bill.paidAt,
      createdAt: bill.createdAt,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const getReceipt = async (req, res) => {
  try {
    const { id } = req.params;
    const patient = await getOrCreatePatient(req.user._id);

    const bill = await Billing.findOne({ _id: id, patient: patient._id });
    if (!bill) return res.status(404).json({ message: 'Billing record not found' });

    const receipt = await Receipt.findOne({ billing: bill._id });
    if (!receipt) return res.status(404).json({ message: 'Receipt not found for this bill' });

    return res.status(200).json({
      id: receipt._id,
      billingId: bill._id,
      receiptNumber: receipt.receiptNumber,
      transactionRef: receipt.transactionRef,
      paymentMethod: receipt.paymentMethod,
      amount: receipt.amount,
      patientName: receipt.patientName,
      description: receipt.description,
      issuedAt: receipt.issuedAt,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Health Timeline (Feature 2)
export const getTimeline = async (req, res) => {
  try {
    const patient = await getOrCreatePatient(req.user._id);
    const events = [];

    // 1. Documents
    const docs = await Document.find({ user: req.user._id });
    docs.forEach((doc) => {
      events.push({
        id: `DOC-${doc._id}`,
        type: 'DOCUMENT',
        title: doc.originalFileName || doc.fileName || 'Uploaded Document',
        details: doc.documentType || 'MEDICAL_REPORT',
        date: doc.eventDate || doc.uploadedAt || doc.createdAt,
      });
    });

    // 2. Medical Records
    const records = await MedicalRecord.find({ patient: patient._id }).populate('doctor', 'name');
    records.forEach((rec) => {
      const drugNames = rec.drugs ? rec.drugs.map((d) => d.name).filter(Boolean) : [];
      events.push({
        id: `REC-${rec._id}`,
        type: 'RECORD',
        title: rec.diagnosis || 'Clinical Consultation',
        details: rec.treatmentPlan || '',
        doctorName: rec.doctor ? rec.doctor.name : 'Attending Physician',
        date: rec.createdAt,
        tags: drugNames,
      });
    });

    // 3. Billing
    const bills = await Billing.find({ patient: patient._id });
    bills.forEach((b) => {
      events.push({
        id: `BIL-${b._id}`,
        type: 'BILLING',
        title: `Billing: ₹${b.totalCost}`,
        details: `${b.description || 'Billing charge'} — ${b.status}`,
        date: b.createdAt,
      });
    });

    // Sort descending by date
    events.sort((a, b) => new Date(b.date) - new Date(a.date));

    return res.status(200).json(events);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Smart Formulary Search (Feature 4)
export const formularySearch = async (req, res) => {
  try {
    const { drug } = req.query;
    if (!drug) return res.status(400).json({ message: 'Drug name is required' });

    let policyContext = '';
    try {
      const chunks = await vectorStoreService.similaritySearch(drug, 3, { user: req.user._id });
      if (chunks.length > 0) {
        policyContext = chunks.map((c) => c.content).join('\n');
      }
    } catch (e) {
      // Continue without context
    }

    const answer = await formularySearchService(drug, policyContext);

    return res.status(200).json({
      query: `Drug search: ${drug}`,
      finalAnswer: answer,
      answer,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Patient AI Chat
export const chat = async (req, res) => {
  try {
    const { query, sessionId } = req.body;
    if (!query) return res.status(400).json({ message: 'Query is required' });

    const result = await processAgentQuery({
      query,
      sessionId,
      patientUserId: req.user._id,
      includeSteps: true,
    });

    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
