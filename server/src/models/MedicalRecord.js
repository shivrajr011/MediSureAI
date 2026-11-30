import mongoose from 'mongoose';

const drugSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    dosage: {
      type: String,
      default: '',
    },
    frequency: {
      type: String,
      default: '',
    },
    duration: {
      type: String,
      default: '',
    },
  },
  { _id: true }
);

const medicalRecordSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
      index: true,
    },
    diagnosis: {
      type: String,
      required: true,
      trim: true,
    },
    treatmentPlan: {
      type: String,
      default: '',
    },
    drugs: [drugSchema],
  },
  {
    timestamps: true,
  }
);

export const MedicalRecord = mongoose.model('MedicalRecord', medicalRecordSchema);
