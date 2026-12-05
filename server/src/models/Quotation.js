import mongoose from 'mongoose';
import { ALLOWED_GST_RATES } from '../utils/calculations.js';

const lineItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    description: {
      type: String,
      required: [true, 'Item description is required'],
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      validate: {
        validator: (v) => Number.isFinite(v) && v > 0,
        message: 'Quantity must be greater than 0',
      },
    },
    unitRate: {
      type: Number,
      required: [true, 'Unit rate is required'],
      min: [0, 'Unit rate cannot be negative'],
    },
    lineAmount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: true }
);

const quotationSchema = new mongoose.Schema(
  {
    quotationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    companySnapshot: {
      type: {
        name: { type: String, trim: true, default: '' },
        address: { type: String, trim: true, default: '' },
        contactNo: { type: String, trim: true, default: '' },
        email: { type: String, trim: true, default: '' },
        gstin: { type: String, trim: true, default: '' },
      },
      default: null,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    quotationDate: {
      type: String,
      required: [true, 'Quotation date is required'],
      trim: true,
    },
    items: {
      type: [lineItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one item is required',
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Discount cannot be negative'],
    },
    taxableAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    gstRate: {
      type: Number,
      required: true,
      enum: ALLOWED_GST_RATES,
    },
    gstAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    grandTotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const Quotation = mongoose.model('Quotation', quotationSchema);
