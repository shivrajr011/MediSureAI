import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const patientSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    medicalRecordNumber: {
      type: String,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    age: {
      type: Number,
      default: null,
    },
    gender: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

patientSchema.pre('save', function (next) {
  if (!this.medicalRecordNumber) {
    this.medicalRecordNumber = `MRN-${uuidv4().replace(/-/g, '').substring(0, 8).toUpperCase()}`;
  }
  next();
});

export const Patient = mongoose.model('Patient', patientSchema);
