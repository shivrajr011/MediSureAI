import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const receiptSchema = new mongoose.Schema(
  {
    billing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Billing',
      required: true,
      unique: true,
    },
    receiptNumber: {
      type: String,
      unique: true,
      required: true,
    },
    transactionRef: {
      type: String,
      required: true,
    },
    paymentMethod: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    patientName: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      default: '',
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

receiptSchema.pre('validate', function (next) {
  if (!this.receiptNumber) {
    this.receiptNumber = `RCP-${Date.now().toString().slice(-6)}-${uuidv4().substring(0, 4).toUpperCase()}`;
  }
  if (!this.transactionRef) {
    this.transactionRef = `TXN-${uuidv4().replace(/-/g, '').substring(0, 12).toUpperCase()}`;
  }
  next();
});

export const Receipt = mongoose.model('Receipt', receiptSchema);
