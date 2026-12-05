export const ALLOWED_GST_RATES = [0, 5, 12, 18];

/**
 * Round a numeric currency value to 2 decimal places.
 * @param {number} value
 * @returns {number}
 */
export function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Parse a strict finite number; returns null if blank or non-numeric.
 * @param {unknown} value
 * @returns {number | null}
 */
function toFiniteNumber(value) {
  if (value === '' || value === null || value === undefined || typeof value === 'boolean') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Validate quotation payload and compute authoritative line and summary totals.
 * @param {object} payload
 * @returns {{ valid: boolean, errors: Record<string, string>, itemErrors: Array<Record<string, string>>, data?: object }}
 */
export function validateAndCalculateQuotation(payload = {}) {
  const errors = {};
  const itemErrors = [];

  const customerName = typeof payload.customerName === 'string' ? payload.customerName.trim() : '';
  if (!customerName) {
    errors.customerName = 'Customer name is required.';
  }

  const rawDate = typeof payload.quotationDate === 'string' ? payload.quotationDate.trim() : '';
  const parsedDate = rawDate ? new Date(rawDate) : null;
  if (!rawDate || !parsedDate || Number.isNaN(parsedDate.getTime())) {
    errors.quotationDate = 'A valid quotation date is required.';
  }

  const rawItems = Array.isArray(payload.items) ? payload.items : [];
  if (rawItems.length === 0) {
    errors.items = 'At least one product or service item is required.';
  }

  const normalizedItems = [];
  rawItems.forEach((item, index) => {
    const rowError = {};
    const description = typeof item?.description === 'string' ? item.description.trim() : '';
    const quantity = toFiniteNumber(item?.quantity);
    const unitRate = toFiniteNumber(item?.unitRate);

    if (!description) {
      rowError.description = 'Description cannot be empty.';
    }
    if (quantity === null || quantity <= 0) {
      rowError.quantity = 'Quantity must be greater than 0.';
    }
    if (unitRate === null || unitRate < 0) {
      rowError.unitRate = 'Unit rate cannot be negative.';
    }

    itemErrors[index] = rowError;

    if (Object.keys(rowError).length === 0) {
      const lineAmount = roundCurrency(quantity * unitRate);
      const normalizedItem = {
        description,
        quantity,
        unitRate: roundCurrency(unitRate),
        lineAmount,
      };
      if (typeof item?.productId === 'string' && /^[a-f\d]{24}$/i.test(item.productId)) {
        normalizedItem.productId = item.productId;
      }
      normalizedItems.push(normalizedItem);
    }
  });

  const hasItemErrors = itemErrors.some((err) => Object.keys(err).length > 0);
  const subtotal = roundCurrency(
    normalizedItems.reduce((sum, item) => sum + item.lineAmount, 0)
  );

  // Discount defaults to 0 only when omitted/blank; otherwise must be finite, >= 0, and <= subtotal
  let discount = 0;
  if (payload.discount !== undefined && payload.discount !== null && payload.discount !== '') {
    const parsedDiscount = toFiniteNumber(payload.discount);
    if (parsedDiscount === null) {
      errors.discount = 'Discount must be a valid number.';
    } else if (parsedDiscount < 0) {
      errors.discount = 'Discount cannot be negative.';
    } else if (!hasItemErrors && roundCurrency(parsedDiscount) > subtotal) {
      errors.discount = 'Discount cannot exceed subtotal.';
    } else {
      discount = roundCurrency(parsedDiscount);
    }
  }

  const parsedGstRate = toFiniteNumber(payload.gstRate);
  if (parsedGstRate === null || !ALLOWED_GST_RATES.includes(parsedGstRate)) {
    errors.gstRate = 'GST rate must be 0%, 5%, 12%, or 18%.';
  }

  if (Object.keys(errors).length > 0 || hasItemErrors) {
    return {
      valid: false,
      errors,
      itemErrors,
    };
  }

  const taxableAmount = roundCurrency(subtotal - discount);
  const gstAmount = roundCurrency((taxableAmount * parsedGstRate) / 100);
  const grandTotal = roundCurrency(taxableAmount + gstAmount);

  return {
    valid: true,
    errors: {},
    itemErrors: [],
    data: {
      customerName,
      quotationDate: rawDate,
      items: normalizedItems,
      subtotal,
      discount,
      taxableAmount,
      gstRate: parsedGstRate,
      gstAmount,
      grandTotal,
    },
  };
}
