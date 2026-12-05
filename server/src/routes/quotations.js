import express from 'express';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import { Quotation } from '../models/Quotation.js';
import { Company } from '../models/Company.js';
import { validateAndCalculateQuotation } from '../utils/calculations.js';

const router = express.Router();

/**
 * Generate a readable, collision-resistant quotation reference number.
 */
function generateQuotationNumber(dateStr) {
  const compactDate = dateStr.replaceAll('-', '').slice(0, 8);
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `QT-${compactDate}-${suffix}`;
}

async function resolveCompanySnapshot(companyId) {
  if (!companyId) {
    return { companyId: null, companySnapshot: null };
  }
  if (!mongoose.isValidObjectId(companyId)) {
    const err = new Error('Invalid company ID.');
    err.statusCode = 400;
    throw err;
  }
  const company = await Company.findById(companyId).lean();
  if (!company) {
    const err = new Error('Selected company was not found.');
    err.statusCode = 404;
    throw err;
  }
  return {
    companyId: company._id,
    companySnapshot: {
      name: company.name,
      address: company.address,
      contactNo: company.contactNo,
      email: company.email || '',
      gstin: company.gstin || '',
    },
  };
}

/**
 * GET /api/quotations
 * List all saved quotations sorted by newest first.
 */
router.get('/', async (_req, res, next) => {
  try {
    const quotations = await Quotation.find().sort({ createdAt: -1 }).lean();
    res.json({ quotations });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/quotations/:id
 * Fetch a single quotation with all line items.
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid quotation ID.' });
    }

    const quotation = await Quotation.findById(id).lean();
    if (!quotation) {
      return res.status(404).json({ message: 'Quotation not found.' });
    }

    res.json({ quotation });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/quotations
 * Validate inputs, compute authoritative totals, and save a quotation to MongoDB.
 */
router.post('/', async (req, res, next) => {
  try {
    const result = validateAndCalculateQuotation(req.body);
    if (!result.valid) {
      return res.status(400).json({
        message: 'Validation failed. Please review the highlighted fields.',
        errors: result.errors,
        itemErrors: result.itemErrors,
      });
    }

    const companyInfo = await resolveCompanySnapshot(req.body?.companyId);

    const quotation = await Quotation.create({
      quotationNumber: generateQuotationNumber(result.data.quotationDate),
      ...companyInfo,
      ...result.data,
    });

    res.status(201).json({ quotation });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    next(err);
  }
});

/**
 * PUT /api/quotations/:id
 * Validate inputs, recalculate totals, and update an existing quotation.
 */
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid quotation ID.' });
    }

    const result = validateAndCalculateQuotation(req.body);
    if (!result.valid) {
      return res.status(400).json({
        message: 'Validation failed. Please review the highlighted fields.',
        errors: result.errors,
        itemErrors: result.itemErrors,
      });
    }

    const companyInfo = await resolveCompanySnapshot(req.body?.companyId);

    const quotation = await Quotation.findByIdAndUpdate(
      id,
      { $set: { ...companyInfo, ...result.data } },
      { new: true, runValidators: true }
    ).lean();

    if (!quotation) {
      return res.status(404).json({ message: 'Quotation not found.' });
    }

    res.json({ quotation });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    next(err);
  }
});

/**
 * DELETE /api/quotations/:id
 * Delete a saved quotation by ID.
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid quotation ID.' });
    }

    const deleted = await Quotation.findByIdAndDelete(id).lean();
    if (!deleted) {
      return res.status(404).json({ message: 'Quotation not found.' });
    }

    res.json({ message: 'Quotation deleted successfully.', id });
  } catch (err) {
    next(err);
  }
});

export default router;
