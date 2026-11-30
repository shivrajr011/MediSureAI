import mongoose from 'mongoose';
import { config } from '../config/config.js';
import { User } from '../models/User.js';
import { Doctor } from '../models/Doctor.js';
import { Patient } from '../models/Patient.js';
import { MedicalRecord } from '../models/MedicalRecord.js';
import { Billing } from '../models/Billing.js';
import { Receipt } from '../models/Receipt.js';
import { Document } from '../models/Document.js';
import { DocumentChunk } from '../models/DocumentChunk.js';
import { generateEmbedding } from '../services/ai/embeddingService.js';
import { classifyClause } from '../services/ai/policyClauseClassifier.js';

const seedDatabase = async () => {
  try {
    console.log('Connecting to MongoDB for seeding...');
    await mongoose.connect(config.mongodbUri);
    console.log('Clearing existing seed data...');

    await Promise.all([
      User.deleteMany({}),
      Doctor.deleteMany({}),
      Patient.deleteMany({}),
      MedicalRecord.deleteMany({}),
      Billing.deleteMany({}),
      Receipt.deleteMany({}),
      Document.deleteMany({}),
      DocumentChunk.deleteMany({}),
    ]);

    console.log('Creating demo users...');

    // 1. Doctor
    const doctorUser = await User.create({
      username: 'doctor_demo',
      email: 'dr.sarah@medisure.ai',
      password: 'password123',
      role: 'DOCTOR',
    });

    const doctorProfile = await Doctor.create({
      user: doctorUser._id,
      name: 'Dr. Sarah Mitchell, MD',
      specialization: 'Internal Medicine & Cardiology',
      hospitalId: 'HOSP-METRO-01',
    });

    // 2. Patient
    const patientUser = await User.create({
      username: 'patient_demo',
      email: 'alex.johnson@example.com',
      password: 'password123',
      role: 'PATIENT',
    });

    const patientProfile = await Patient.create({
      user: patientUser._id,
      name: 'Alex Johnson',
      age: 38,
      gender: 'Male',
      medicalRecordNumber: 'MRN-AJ789012',
    });

    // 3. Admin
    await User.create({
      username: 'admin_demo',
      email: 'admin@medisure.ai',
      password: 'password123',
      role: 'ADMIN',
    });

    console.log('Creating sample clinical records...');
    const record1 = await MedicalRecord.create({
      patient: patientProfile._id,
      doctor: doctorProfile._id,
      diagnosis: 'Acute Bronchitis & Seasonal Asthma Exacerbation',
      treatmentPlan: '5-day course of bronchodilators, oral hydration, rest, and follow-up in 2 weeks.',
      drugs: [
        { name: 'Albuterol Inhaler', dosage: '90mcg', frequency: '2 puffs every 4-6h', duration: '14 days' },
        { name: 'Amoxicillin', dosage: '500mg', frequency: 'TID', duration: '7 days' },
      ],
    });

    console.log('Creating billing and receipts...');
    const bill1 = await Billing.create({
      patient: patientProfile._id,
      record: record1._id,
      totalCost: 1850,
      description: 'Pulmonary Consultation & Nebulization Session',
      status: 'PENDING',
    });

    const bill2 = await Billing.create({
      patient: patientProfile._id,
      record: record1._id,
      totalCost: 4500,
      description: 'Comprehensive Cardiopulmonary Diagnostic Panel',
      status: 'PAID',
      paymentMethod: 'CREDIT_CARD',
      paidAt: new Date(Date.now() - 3 * 24 * 3600 * 1000),
    });

    await Receipt.create({
      billing: bill2._id,
      paymentMethod: 'CREDIT_CARD',
      amount: 4500,
      patientName: patientProfile.name,
      description: bill2.description,
      issuedAt: bill2.paidAt,
    });

    console.log('Creating sample insurance policy document and vector chunks...');
    const samplePolicyDoc = await Document.create({
      user: patientUser._id,
      fileName: 'MediSure_Comprehensive_Health_Policy_2026.pdf',
      originalFileName: 'MediSure_Comprehensive_Health_Policy_2026.pdf',
      contentType: 'application/pdf',
      fileSize: 1048576,
      documentType: 'INSURANCE_POLICY',
      status: 'PROCESSED',
      chunkCount: 4,
      uploadedAt: new Date(Date.now() - 10 * 24 * 3600 * 1000),
      processedAt: new Date(),
    });

    const policyClauses = [
      {
        content: 'Section 4.1 Inpatient Hospitalization: The insurer will reimburse medically necessary hospitalization expenses exceeding 24 hours up to the sum insured of ₹10,00,000. Room rent is subject to a 1% per day sub-limit of total sum insured.',
        index: 0,
      },
      {
        content: 'Section 6.2 Pre-existing Conditions Waiting Period: Any pre-existing condition, ailment, or injury shall be covered after a continuous waiting period of 24 months from the policy commencement date.',
        index: 1,
      },
      {
        content: 'Section 8.1 Exclusions: Cosmetic or plastic surgery, dental surgeries (unless resulting from accidental bodily injury requiring hospitalization), and experimental treatments are explicitly excluded from coverage.',
        index: 2,
      },
      {
        content: 'Section 9.4 Co-payment & Deductibles: A mandatory 10% co-payment applies to all claims incurred in non-network hospital facilities. Cashless claims at designated network providers incur 0% standard co-pay.',
        index: 3,
      },
    ];

    for (const clause of policyClauses) {
      const vector = await generateEmbedding(clause.content);
      await DocumentChunk.create({
        documentId: samplePolicyDoc._id,
        user: patientUser._id,
        content: clause.content,
        chunkIndex: clause.index,
        startPosition: clause.index * 300,
        endPosition: (clause.index + 1) * 300,
        metadata: {
          clauseCategory: classifyClause(clause.content),
          fileName: samplePolicyDoc.originalFileName,
          documentType: 'INSURANCE_POLICY',
        },
        embedding: vector,
        embeddingStatus: 'GENERATED',
        embeddingModel: 'local/hybrid',
        embeddingGeneratedAt: new Date(),
      });
    }

    console.log('✨ Database successfully seeded!');
    console.log('----------------------------------------------------');
    console.log('Credentials:');
    console.log('• Doctor:  username: doctor_demo  | password: password123');
    console.log('• Patient: username: patient_demo | password: password123');
    console.log('• Admin:   username: admin_demo   | password: password123');
    console.log('----------------------------------------------------');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();
