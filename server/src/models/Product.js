import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Product/Service name is required'],
      trim: true,
    },
    unitRate: {
      type: Number,
      required: [true, 'Unit rate is required'],
      min: [0, 'Unit rate cannot be negative'],
    },
    unit: {
      type: String,
      trim: true,
      default: 'Unit',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export const Product = mongoose.model('Product', productSchema);
