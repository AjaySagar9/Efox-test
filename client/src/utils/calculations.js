export const ALLOWED_GST_RATES = [0, 5, 12, 18];

export function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatINR(amount) {
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

function toFiniteNumber(value) {
  if (value === '' || value === null || value === undefined || typeof value === 'boolean') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Live preview calculation (handles partially invalid rows gracefully without crashing).
 */
export function computeQuotationPreview(items = [], discountInput = 0, gstRateInput = 18) {
  const lineAmounts = items.map((item) => {
    const qty = toFiniteNumber(item?.quantity);
    const rate = toFiniteNumber(item?.unitRate);
    if (qty === null || rate === null || qty < 0 || rate < 0) {
      return 0;
    }
    return roundCurrency(qty * rate);
  });

  const subtotal = roundCurrency(lineAmounts.reduce((sum, amt) => sum + amt, 0));
  const parsedDiscount = toFiniteNumber(discountInput);
  const discount = parsedDiscount !== null && parsedDiscount >= 0 ? roundCurrency(parsedDiscount) : 0;
  const taxableAmount = roundCurrency(Math.max(0, subtotal - discount));
  const parsedGst = toFiniteNumber(gstRateInput);
  const gstRate = ALLOWED_GST_RATES.includes(parsedGst) ? parsedGst : 0;
  const gstAmount = roundCurrency((taxableAmount * gstRate) / 100);
  const grandTotal = roundCurrency(taxableAmount + gstAmount);

  return {
    lineAmounts,
    subtotal,
    discount,
    taxableAmount,
    gstRate,
    gstAmount,
    grandTotal,
  };
}

/**
 * Strict validation matching the Express API rules.
 */
export function validateQuotationForm(formState) {
  const errors = {};
  const itemErrors = [];

  const customerName = typeof formState.customerName === 'string' ? formState.customerName.trim() : '';
  if (!customerName) {
    errors.customerName = 'Customer name is required.';
  }

  const quotationDate = typeof formState.quotationDate === 'string' ? formState.quotationDate.trim() : '';
  const parsedDate = quotationDate ? new Date(quotationDate) : null;
  if (!quotationDate || !parsedDate || Number.isNaN(parsedDate.getTime())) {
    errors.quotationDate = 'Quotation date is required.';
  }

  const rawItems = Array.isArray(formState.items) ? formState.items : [];
  if (rawItems.length === 0) {
    errors.items = 'At least one item is required.';
  }

  let subtotal = 0;
  rawItems.forEach((item, index) => {
    const rowError = {};
    const description = typeof item?.description === 'string' ? item.description.trim() : '';
    const quantity = toFiniteNumber(item?.quantity);
    const unitRate = toFiniteNumber(item?.unitRate);

    if (!description) {
      rowError.description = 'Description is required.';
    }
    if (quantity === null || quantity <= 0) {
      rowError.quantity = 'Quantity must be > 0.';
    }
    if (unitRate === null || unitRate < 0) {
      rowError.unitRate = 'Rate cannot be negative.';
    }

    itemErrors[index] = rowError;
    if (Object.keys(rowError).length === 0) {
      subtotal = roundCurrency(subtotal + roundCurrency(quantity * unitRate));
    }
  });

  const hasItemErrors = itemErrors.some((err) => Object.keys(err).length > 0);

  if (formState.discount !== '' && formState.discount !== null && formState.discount !== undefined) {
    const discount = toFiniteNumber(formState.discount);
    if (discount === null) {
      errors.discount = 'Discount must be a valid number.';
    } else if (discount < 0) {
      errors.discount = 'Discount cannot be negative.';
    } else if (!hasItemErrors && roundCurrency(discount) > subtotal) {
      errors.discount = 'Discount cannot exceed subtotal.';
    }
  }

  const gstRate = toFiniteNumber(formState.gstRate);
  if (gstRate === null || !ALLOWED_GST_RATES.includes(gstRate)) {
    errors.gstRate = 'Select a valid GST rate (0%, 5%, 12%, or 18%).';
  }

  return {
    valid: Object.keys(errors).length === 0 && !hasItemErrors,
    errors,
    itemErrors,
  };
}
