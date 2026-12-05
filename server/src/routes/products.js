import express from 'express';
import mongoose from 'mongoose';
import { Company } from '../models/Company.js';
import { Product } from '../models/Product.js';
import { roundCurrency } from '../utils/calculations.js';

const router = express.Router();

function validateSingleProduct(rawItem = {}) {
  const errors = {};
  const name = typeof rawItem.name === 'string' ? rawItem.name.trim() : '';
  const unit = typeof rawItem.unit === 'string' && rawItem.unit.trim() ? rawItem.unit.trim() : 'Unit';
  const description = typeof rawItem.description === 'string' ? rawItem.description.trim() : '';

  const rateVal =
    rawItem.unitRate === '' || rawItem.unitRate === null || rawItem.unitRate === undefined
      ? null
      : Number(rawItem.unitRate);

  if (!name) {
    errors.name = 'Product/Service name cannot be empty.';
  }
  if (rateVal === null || !Number.isFinite(rateVal) || rateVal < 0) {
    errors.unitRate = 'Unit rate must be 0 or greater.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      name,
      unitRate: rateVal !== null && Number.isFinite(rateVal) ? roundCurrency(rateVal) : 0,
      unit,
      description,
    },
  };
}

/**
 * GET /api/products
 * List products (optionally filtered by ?companyId=...).
 */
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.companyId) {
      if (!mongoose.isValidObjectId(req.query.companyId)) {
        return res.status(400).json({ message: 'Invalid companyId filter.' });
      }
      filter.companyId = req.query.companyId;
    }

    const products = await Product.find(filter)
      .populate('companyId', 'name address contactNo')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ products });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/products
 * Create one product OR multiple products for a company.
 * Accepts either { companyId, name, unitRate, unit, description }
 * or { companyId, products: [{ name, unitRate, unit, description }, ...] }.
 */
router.post('/', async (req, res, next) => {
  try {
    const { companyId } = req.body || {};
    if (!companyId || !mongoose.isValidObjectId(companyId)) {
      return res.status(400).json({
        message: 'Please select a valid company.',
        errors: { companyId: 'A valid company is required.' },
      });
    }

    const companyExists = await Company.exists({ _id: companyId });
    if (!companyExists) {
      return res.status(404).json({
        message: 'Selected company does not exist.',
        errors: { companyId: 'Selected company was not found.' },
      });
    }

    // Batch mode when `products` array is provided
    if (Array.isArray(req.body.products)) {
      if (req.body.products.length === 0) {
        return res.status(400).json({
          message: 'Add at least one product row.',
          errors: { products: 'At least one product is required.' },
        });
      }

      const rowErrors = [];
      const docsToCreate = [];

      req.body.products.forEach((row, index) => {
        const parsed = validateSingleProduct(row);
        rowErrors[index] = parsed.errors;
        if (parsed.valid) {
          docsToCreate.push({ companyId, ...parsed.data });
        }
      });

      const hasRowErrors = rowErrors.some((e) => Object.keys(e).length > 0);
      if (hasRowErrors) {
        return res.status(400).json({
          message: 'Please fix the highlighted product fields.',
          rowErrors,
        });
      }

      const created = await Product.insertMany(docsToCreate);
      const ids = created.map((doc) => doc._id);
      const populated = await Product.find({ _id: { $in: ids } })
        .populate('companyId', 'name address contactNo')
        .sort({ createdAt: -1 })
        .lean();

      return res.status(201).json({ products: populated });
    }

    // Single product mode
    const parsed = validateSingleProduct(req.body);
    if (!parsed.valid) {
      return res.status(400).json({
        message: 'Validation failed. Please review the highlighted fields.',
        errors: parsed.errors,
      });
    }

    const created = await Product.create({ companyId, ...parsed.data });
    const populated = await Product.findById(created._id)
      .populate('companyId', 'name address contactNo')
      .lean();

    res.status(201).json({ product: populated });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/products/:id
 * Update a product.
 */
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid product ID.' });
    }

    const updates = {};
    if (req.body.companyId !== undefined) {
      if (!mongoose.isValidObjectId(req.body.companyId)) {
        return res.status(400).json({
          message: 'Please select a valid company.',
          errors: { companyId: 'A valid company is required.' },
        });
      }
      const companyExists = await Company.exists({ _id: req.body.companyId });
      if (!companyExists) {
        return res.status(404).json({
          message: 'Selected company does not exist.',
          errors: { companyId: 'Selected company was not found.' },
        });
      }
      updates.companyId = req.body.companyId;
    }

    const parsed = validateSingleProduct(req.body);
    if (!parsed.valid) {
      return res.status(400).json({
        message: 'Validation failed. Please review the highlighted fields.',
        errors: parsed.errors,
      });
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { $set: { ...updates, ...parsed.data } },
      { new: true, runValidators: true }
    )
      .populate('companyId', 'name address contactNo')
      .lean();

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    res.json({ product });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/products/:id
 * Delete a product.
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid product ID.' });
    }

    const deleted = await Product.findByIdAndDelete(id).lean();
    if (!deleted) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    res.json({ message: 'Product deleted successfully.', id });
  } catch (err) {
    next(err);
  }
});

export default router;
