import { useEffect, useState } from 'react';
import {
  ALLOWED_GST_RATES,
  computeQuotationPreview,
  formatINR,
  validateQuotationForm,
} from '../utils/calculations.js';

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createEmptyItem() {
  return {
    description: '',
    quantity: 1,
    unitRate: '',
  };
}

function createInitialState(editingQuotation) {
  if (editingQuotation) {
    return {
      customerName: editingQuotation.customerName || '',
      quotationDate: editingQuotation.quotationDate || getTodayDateString(),
      items: editingQuotation.items?.length
        ? editingQuotation.items.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unitRate: item.unitRate,
          }))
        : [createEmptyItem()],
      discount: editingQuotation.discount ?? 0,
      gstRate: editingQuotation.gstRate ?? 18,
    };
  }

  return {
    customerName: '',
    quotationDate: getTodayDateString(),
    items: [createEmptyItem()],
    discount: 0,
    gstRate: 18,
  };
}

export default function QuotationForm({
  editingQuotation,
  onSave,
  onCancelEdit,
  saving,
}) {
  const [form, setForm] = useState(() => createInitialState(editingQuotation));
  const [errors, setErrors] = useState({});
  const [itemErrors, setItemErrors] = useState([]);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    setForm(createInitialState(editingQuotation));
    setErrors({});
    setItemErrors([]);
    setSubmitError('');
  }, [editingQuotation]);

  const preview = computeQuotationPreview(form.items, form.discount, form.gstRate);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setSubmitError('');
  };

  const handleItemChange = (index, field, value) => {
    setForm((prev) => {
      const nextItems = prev.items.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      );
      return { ...prev, items: nextItems };
    });
    setItemErrors((prev) => {
      if (!prev[index]?.[field]) return prev;
      const next = [...prev];
      next[index] = { ...next[index] };
      delete next[index][field];
      return next;
    });
    setSubmitError('');
  };

  const handleAddItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyItem()],
    }));
    setErrors((prev) => {
      if (!prev.items) return prev;
      const next = { ...prev };
      delete next.items;
      return next;
    });
  };

  const handleRemoveItem = (index) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index),
    }));
    setItemErrors((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleReset = () => {
    setForm(createInitialState(null));
    setErrors({});
    setItemErrors([]);
    setSubmitError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const validation = validateQuotationForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      setItemErrors(validation.itemErrors);
      setSubmitError('Please fix the highlighted validation errors before saving.');
      return;
    }

    const payload = {
      customerName: form.customerName.trim(),
      quotationDate: form.quotationDate,
      items: form.items.map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity),
        unitRate: Number(item.unitRate),
      })),
      discount: form.discount === '' ? 0 : Number(form.discount),
      gstRate: Number(form.gstRate),
    };

    try {
      await onSave(payload, editingQuotation?._id);
      if (!editingQuotation) {
        handleReset();
      }
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      if (err.itemErrors) setItemErrors(err.itemErrors);
      setSubmitError(err.message || 'Unable to save quotation.');
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>
            {editingQuotation
              ? `Edit Quotation (${editingQuotation.quotationNumber})`
              : 'Create New Quotation'}
          </h2>
          <p className="muted-text">
            Add products or services, apply discount &amp; GST, and save to MongoDB.
          </p>
        </div>
        {editingQuotation && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancelEdit}
            disabled={saving}
          >
            Cancel Edit
          </button>
        )}
      </div>

      {submitError && (
        <div className="alert alert-error" role="alert">
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="customerName">
              Customer Name <span className="required">*</span>
            </label>
            <input
              id="customerName"
              type="text"
              placeholder="e.g. Acme Services Pvt Ltd"
              value={form.customerName}
              onChange={(e) => handleFieldChange('customerName', e.target.value)}
              className={errors.customerName ? 'input-error' : ''}
            />
            {errors.customerName && (
              <span className="field-error">{errors.customerName}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="quotationDate">
              Quotation Date <span className="required">*</span>
            </label>
            <input
              id="quotationDate"
              type="date"
              value={form.quotationDate}
              onChange={(e) => handleFieldChange('quotationDate', e.target.value)}
              className={errors.quotationDate ? 'input-error' : ''}
            />
            {errors.quotationDate && (
              <span className="field-error">{errors.quotationDate}</span>
            )}
          </div>
        </div>

        <div className="section-heading-row">
          <div>
            <h3>Line Items</h3>
            {errors.items && <span className="field-error">{errors.items}</span>}
          </div>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleAddItem}
          >
            + Add Item
          </button>
        </div>

        <div className="table-wrap">
          <table className="items-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>#</th>
                <th>Product / Service Description</th>
                <th style={{ width: '115px' }}>Qty</th>
                <th style={{ width: '150px' }}>Unit Rate (INR)</th>
                <th style={{ width: '150px' }} className="text-right">
                  Line Amount
                </th>
                <th style={{ width: '85px' }} className="text-center">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {form.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-row">
                    No items added. Click &ldquo;+ Add Item&rdquo; to add a product or service.
                  </td>
                </tr>
              ) : (
                form.items.map((item, index) => {
                  const rowErr = itemErrors[index] || {};
                  return (
                    <tr key={index}>
                      <td className="row-index">{index + 1}</td>
                      <td>
                        <input
                          type="text"
                          aria-label={`Item ${index + 1} description`}
                          placeholder="e.g. Website Redesign & Setup"
                          value={item.description}
                          onChange={(e) =>
                            handleItemChange(index, 'description', e.target.value)
                          }
                          className={rowErr.description ? 'input-error' : ''}
                        />
                        {rowErr.description && (
                          <span className="field-error">{rowErr.description}</span>
                        )}
                      </td>
                      <td>
                        <input
                          type="number"
                          aria-label={`Item ${index + 1} quantity`}
                          min="0.01"
                          step="any"
                          value={item.quantity}
                          onChange={(e) =>
                            handleItemChange(index, 'quantity', e.target.value)
                          }
                          className={rowErr.quantity ? 'input-error' : ''}
                        />
                        {rowErr.quantity && (
                          <span className="field-error">{rowErr.quantity}</span>
                        )}
                      </td>
                      <td>
                        <input
                          type="number"
                          aria-label={`Item ${index + 1} unit rate`}
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                          value={item.unitRate}
                          onChange={(e) =>
                            handleItemChange(index, 'unitRate', e.target.value)
                          }
                          className={rowErr.unitRate ? 'input-error' : ''}
                        />
                        {rowErr.unitRate && (
                          <span className="field-error">{rowErr.unitRate}</span>
                        )}
                      </td>
                      <td className="text-right tabular-num line-amount-cell">
                        {formatINR(preview.lineAmounts[index] || 0)}
                      </td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          onClick={() => handleRemoveItem(index)}
                          title="Remove line item"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="totals-layout">
          <div className="tax-controls">
            <div className="form-field">
              <label htmlFor="discount">Discount Amount (INR)</label>
              <input
                id="discount"
                type="number"
                min="0"
                step="0.01"
                value={form.discount}
                onChange={(e) => handleFieldChange('discount', e.target.value)}
                className={errors.discount ? 'input-error' : ''}
              />
              {errors.discount && (
                <span className="field-error">{errors.discount}</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="gstRate">GST Rate</label>
              <select
                id="gstRate"
                value={form.gstRate}
                onChange={(e) => handleFieldChange('gstRate', Number(e.target.value))}
                className={errors.gstRate ? 'input-error' : ''}
              >
                {ALLOWED_GST_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}% GST
                  </option>
                ))}
              </select>
              {errors.gstRate && (
                <span className="field-error">{errors.gstRate}</span>
              )}
            </div>
          </div>

          <div className="summary-box" aria-label="Quotation calculation summary">
            <div className="summary-row">
              <span>Subtotal</span>
              <span className="tabular-num">{formatINR(preview.subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Discount</span>
              <span className="tabular-num discount-val">
                - {formatINR(preview.discount)}
              </span>
            </div>
            <div className="summary-row">
              <span>Taxable Amount</span>
              <span className="tabular-num">{formatINR(preview.taxableAmount)}</span>
            </div>
            <div className="summary-row">
              <span>GST ({preview.gstRate}%)</span>
              <span className="tabular-num">{formatINR(preview.gstAmount)}</span>
            </div>
            <div className="summary-row summary-grand-total">
              <span>Grand Total</span>
              <span className="tabular-num">{formatINR(preview.grandTotal)}</span>
            </div>
          </div>
        </div>

        <div className="form-actions">
          {!editingQuotation && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleReset}
              disabled={saving}
            >
              Clear Form
            </button>
          )}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving
              ? 'Saving...'
              : editingQuotation
              ? 'Update Quotation'
              : 'Save Quotation'}
          </button>
        </div>
      </form>
    </section>
  );
}
