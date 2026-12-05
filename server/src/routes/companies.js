import express from 'express';
import mongoose from 'mongoose';
import { Company } from '../models/Company.js';
import { Product } from '../models/Product.js';

const router = express.Router();

function validateCompanyPayload(body = {}) {
  const errors = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  const contactNo = typeof body.contactNo === 'string' ? body.contactNo.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const gstin = typeof body.gstin === 'string' ? body.gstin.trim() : '';

  if (!name) {
    errors.name = 'Company name is required.';
  }
  if (!address) {
    errors.address = 'Company address is required.';
  }
  if (!contactNo) {
    errors.contactNo = 'Contact number is required.';
  } else if (!/^[+\d\s()-]{6,20}$/.test(contactNo)) {
    errors.contactNo = 'Enter a valid contact number (6–20 digits/characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { name, address, contactNo, email, gstin },
  };
}

/**
 * GET /api/companies
 * List all companies with product counts.
 */
router.get('/', async (_req, res, next) => {
  try {
    const [companies, counts] = await Promise.all([
      Company.find().sort({ createdAt: -1 }).lean(),
      Product.aggregate([
        { $group: { _id: '$companyId', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const enriched = companies.map((company) => ({
      ...company,
      productCount: countMap.get(String(company._id)) || 0,
    }));

    res.json({ companies: enriched });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/companies
 * Create a new company.
 */
router.post('/', async (req, res, next) => {
  try {
    const result = validateCompanyPayload(req.body);
    if (!result.valid) {
      return res.status(400).json({
        message: 'Validation failed. Please review the highlighted fields.',
        errors: result.errors,
      });
    }

    const company = await Company.create(result.data);
    res.status(201).json({
      company: {
        ...company.toObject(),
        productCount: 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/companies/:id
 * Update an existing company.
 */
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid company ID.' });
    }

    const result = validateCompanyPayload(req.body);
    if (!result.valid) {
      return res.status(400).json({
        message: 'Validation failed. Please review the highlighted fields.',
        errors: result.errors,
      });
    }

    const company = await Company.findByIdAndUpdate(
      id,
      { $set: result.data },
      { new: true, runValidators: true }
    ).lean();

    if (!company) {
      return res.status(404).json({ message: 'Company not found.' });
    }

    const productCount = await Product.countDocuments({ companyId: id });
    res.json({ company: { ...company, productCount } });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/companies/:id
 * Delete a company and its associated products.
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid company ID.' });
    }

    const deleted = await Company.findByIdAndDelete(id).lean();
    if (!deleted) {
      return res.status(404).json({ message: 'Company not found.' });
    }

    await Product.deleteMany({ companyId: id });
    res.json({ message: 'Company and its products deleted successfully.', id });
  } catch (err) {
    next(err);
  }
});

export default router;
