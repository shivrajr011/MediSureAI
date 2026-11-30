import { Doctor } from '../models/Doctor.js';
import { Patient } from '../models/Patient.js';
import { MedicalRecord } from '../models/MedicalRecord.js';
import { Billing } from '../models/Billing.js';

const getDoctorOrThrow = async (userId) => {
  let doctor = await Doctor.findOne({ user: userId });
  if (!doctor) {
    doctor = await Doctor.create({
      user: userId,
      name: 'Dr. Physician',
      specialization: 'General Medicine',
    });
  }
  return doctor;
};

// Profile
export const getProfile = async (req, res) => {
  try {
    const doctor = await getDoctorOrThrow(req.user._id);
    return res.status(200).json({
      id: doctor._id,
      userId: req.user._id,
      name: doctor.name,
      specialization: doctor.specialization,
      hospitalId: doctor.hospitalId,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const createOrUpdateProfile = async (req, res) => {
  try {
    const { name, specialization, hospitalId } = req.body;
    let doctor = await Doctor.findOne({ user: req.user._id });

    if (!doctor) {
      doctor = new Doctor({ user: req.user._id, name, specialization, hospitalId });
    } else {
      if (name) doctor.name = name;
      if (specialization) doctor.specialization = specialization;
      if (hospitalId !== undefined) doctor.hospitalId = hospitalId;
    }

    await doctor.save();
    return res.status(200).json({
      id: doctor._id,
      userId: req.user._id,
      name: doctor.name,
      specialization: doctor.specialization,
      hospitalId: doctor.hospitalId,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Patients
export const getMyPatients = async (req, res) => {
  try {
    const doctor = await getDoctorOrThrow(req.user._id);
    const records = await MedicalRecord.find({ doctor: doctor._id }).select('patient');
    const patientIds = [...new Set(records.map((r) => r.patient.toString()))];

    const patients = await Patient.find({ _id: { $in: patientIds } });
    return res.status(200).json(
      patients.map((p) => ({
        id: p._id,
        userId: p.user,
        medicalRecordNumber: p.medicalRecordNumber,
        name: p.name,
        age: p.age,
        gender: p.gender,
      }))
    );
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const lookupPatientByMrn = async (req, res) => {
  try {
    const { mrn } = req.query;
    if (!mrn) return res.status(400).json({ message: 'MRN is required' });

    const patient = await Patient.findOne({
      medicalRecordNumber: { $regex: new RegExp(`^${mrn.trim()}$`, 'i') },
    });

    if (!patient) {
      return res.status(404).json({ message: `No patient found with MRN: ${mrn}` });
    }

    return res.status(200).json({
      id: patient._id,
      userId: patient.user,
      medicalRecordNumber: patient.medicalRecordNumber,
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const getPatientHistory = async (req, res) => {
  try {
    const { userId } = req.params;
    const patient = await Patient.findOne({ $or: [{ user: userId }, { _id: userId }] });
    if (!patient) return res.status(404).json({ message: 'Patient not found' });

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

// Records
export const createMedicalRecord = async (req, res) => {
  try {
    const doctor = await getDoctorOrThrow(req.user._id);
    const { patientId, diagnosis, treatmentPlan, drugs } = req.body;

    let patient = await Patient.findById(patientId);
    if (!patient) {
      patient = await Patient.findOne({ user: patientId });
    }
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    const record = await MedicalRecord.create({
      doctor: doctor._id,
      patient: patient._id,
      diagnosis,
      treatmentPlan,
      drugs: drugs || [],
    });

    return res.status(201).json({
      id: record._id,
      patientId: patient._id,
      patientName: patient.name,
      patientMrn: patient.medicalRecordNumber,
      doctorId: doctor._id,
      doctorName: doctor.name,
      diagnosis: record.diagnosis,
      treatmentPlan: record.treatmentPlan,
      drugs: record.drugs,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const getMyRecords = async (req, res) => {
  try {
    const doctor = await getDoctorOrThrow(req.user._id);
    const records = await MedicalRecord.find({ doctor: doctor._id })
      .populate('patient', 'name medicalRecordNumber')
      .sort({ createdAt: -1 });

    return res.status(200).json(
      records.map((r) => ({
        id: r._id,
        patientId: r.patient?._id,
        patientName: r.patient?.name,
        patientMrn: r.patient?.medicalRecordNumber,
        doctorId: doctor._id,
        doctorName: doctor.name,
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

export const getMedicalRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const record = await MedicalRecord.findById(id)
      .populate('patient', 'name medicalRecordNumber')
      .populate('doctor', 'name specialization');

    if (!record) return res.status(404).json({ message: 'Record not found' });

    return res.status(200).json({
      id: record._id,
      patientId: record.patient?._id,
      patientName: record.patient?.name,
      patientMrn: record.patient?.medicalRecordNumber,
      doctorId: record.doctor?._id,
      doctorName: record.doctor?.name,
      diagnosis: record.diagnosis,
      treatmentPlan: record.treatmentPlan,
      drugs: record.drugs || [],
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const updateMedicalRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const { diagnosis, treatmentPlan, drugs } = req.body;

    const record = await MedicalRecord.findById(id);
    if (!record) return res.status(404).json({ message: 'Record not found' });

    if (diagnosis) record.diagnosis = diagnosis;
    if (treatmentPlan !== undefined) record.treatmentPlan = treatmentPlan;
    if (drugs) record.drugs = drugs;

    await record.save();
    return res.status(200).json({
      id: record._id,
      diagnosis: record.diagnosis,
      treatmentPlan: record.treatmentPlan,
      drugs: record.drugs,
      updatedAt: record.updatedAt,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const deleteMedicalRecord = async (req, res) => {
  try {
    const { id } = req.params;
    await MedicalRecord.findByIdAndDelete(id);
    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Billing
export const createBilling = async (req, res) => {
  try {
    const { patientId, recordId, totalCost, description } = req.body;

    let patient = await Patient.findById(patientId);
    if (!patient) patient = await Patient.findOne({ user: patientId });
    if (!patient) return res.status(404).json({ message: 'Patient not found' });

    const bill = await Billing.create({
      patient: patient._id,
      record: recordId || null,
      totalCost,
      description: description || 'Clinical consultation & services',
      status: 'PENDING',
    });

    return res.status(201).json({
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

export const getMyBilling = async (req, res) => {
  try {
    const bills = await Billing.find()
      .populate('patient', 'name medicalRecordNumber')
      .sort({ createdAt: -1 });

    return res.status(200).json(
      bills.map((b) => ({
        id: b._id,
        patientId: b.patient?._id,
        patientName: b.patient?.name,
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
