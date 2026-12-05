import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAndCalculateQuotation, roundCurrency } from '../src/utils/calculations.js';

test('calculates line amounts, subtotal, taxable amount, GST, and grand total accurately', () => {
  const result = validateAndCalculateQuotation({
    customerName: 'Acme Services Pvt Ltd',
    quotationDate: '2026-12-05',
    items: [
      { description: 'Web Development', quantity: 2, unitRate: 15000 },
      { description: 'Cloud Setup', quantity: 1, unitRate: 5000 },
    ],
    discount: 2000,
    gstRate: 18,
  });

  assert.equal(result.valid, true);
  assert.equal(result.data.subtotal, 35000);
  assert.equal(result.data.discount, 2000);
  assert.equal(result.data.taxableAmount, 33000);
  assert.equal(result.data.gstAmount, 5940);
  assert.equal(result.data.grandTotal, 38940);
});

test('supports all valid GST tiers (0%, 5%, 12%, 18%) and decimal rounding', () => {
  for (const gstRate of [0, 5, 12, 18]) {
    const result = validateAndCalculateQuotation({
      customerName: 'Beta Corp',
      quotationDate: '2026-12-05',
      items: [{ description: 'Consulting', quantity: 3, unitRate: 333.33 }],
      discount: 99.99,
      gstRate,
    });
    assert.equal(result.valid, true);
    assert.equal(result.data.subtotal, 999.99);
    assert.equal(result.data.taxableAmount, 900);
    assert.equal(result.data.gstAmount, roundCurrency((900 * gstRate) / 100));
    assert.equal(result.data.grandTotal, roundCurrency(900 + (900 * gstRate) / 100));
  }
});

test('rejects empty description, quantity <= 0, negative unit rate, and empty items', () => {
  const emptyItemsResult = validateAndCalculateQuotation({
    customerName: 'Test Client',
    quotationDate: '2026-12-05',
    items: [],
    discount: 0,
    gstRate: 18,
  });
  assert.equal(emptyItemsResult.valid, false);
  assert.ok(emptyItemsResult.errors.items);

  const invalidRowResult = validateAndCalculateQuotation({
    customerName: 'Test Client',
    quotationDate: '2026-12-05',
    items: [
      { description: '   ', quantity: 0, unitRate: -50 },
    ],
    discount: 0,
    gstRate: 12,
  });
  assert.equal(invalidRowResult.valid, false);
  assert.ok(invalidRowResult.itemErrors[0].description);
  assert.ok(invalidRowResult.itemErrors[0].quantity);
  assert.ok(invalidRowResult.itemErrors[0].unitRate);
});

test('rejects negative discount, discount exceeding subtotal, and unsupported GST rate', () => {
  const negativeDiscount = validateAndCalculateQuotation({
    customerName: 'Test Client',
    quotationDate: '2026-12-05',
    items: [{ description: 'Audit', quantity: 1, unitRate: 1000 }],
    discount: -10,
    gstRate: 5,
  });
  assert.equal(negativeDiscount.valid, false);
  assert.ok(negativeDiscount.errors.discount);

  const excessiveDiscount = validateAndCalculateQuotation({
    customerName: 'Test Client',
    quotationDate: '2026-12-05',
    items: [{ description: 'Audit', quantity: 1, unitRate: 1000 }],
    discount: 1000.01,
    gstRate: 5,
  });
  assert.equal(excessiveDiscount.valid, false);
  assert.ok(excessiveDiscount.errors.discount);

  const invalidGst = validateAndCalculateQuotation({
    customerName: 'Test Client',
    quotationDate: '2026-12-05',
    items: [{ description: 'Audit', quantity: 1, unitRate: 1000 }],
    discount: 0,
    gstRate: 28,
  });
  assert.equal(invalidGst.valid, false);
  assert.ok(invalidGst.errors.gstRate);
});
