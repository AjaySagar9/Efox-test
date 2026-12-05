import { useEffect, useMemo, useState } from 'react';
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
    productId: null,
    description: '',
    quantity: 1,
    unitRate: '',
  };
}

function createInitialState(editingQuotation, preselectedCompanyId = '') {
  if (editingQuotation) {
    return {
      companyId: editingQuotation.companyId || '',
      customerName: editingQuotation.customerName || '',
      quotationDate: editingQuotation.quotationDate || getTodayDateString(),
      items: editingQuotation.items?.length
        ? editingQuotation.items.map((item) => ({
            productId: item.productId || null,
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
    companyId: preselectedCompanyId || '',
    customerName: '',
    quotationDate: getTodayDateString(),
    items: [createEmptyItem()],
    discount: 0,
    gstRate: 18,
  };
}

export default function QuotationForm({
  editingQuotation,
  companies = [],
  products = [],
  preselectedCompanyId = '',
  onSave,
  onCancelEdit,
  onOpenCompaniesTab,
  onOpenProductsTab,
  saving,
}) {
  const [form, setForm] = useState(() =>
    createInitialState(editingQuotation, preselectedCompanyId)
  );
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [itemErrors, setItemErrors] = useState([]);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    setForm(createInitialState(editingQuotation, preselectedCompanyId));
    setSelectedProductIds([]);
    setErrors({});
    setItemErrors([]);
    setSubmitError('');
  }, [editingQuotation, preselectedCompanyId]);

  const selectedCompany = useMemo(
    () => companies.find((c) => c._id === form.companyId) || null,
    [companies, form.companyId]
  );

  const companyProducts = useMemo(() => {
    if (!form.companyId) return [];
    return products.filter((p) => (p.companyId?._id || p.companyId) === form.companyId);
  }, [products, form.companyId]);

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

  const handleCompanySelect = (companyId) => {
    setForm((prev) => ({ ...prev, companyId }));
    setSelectedProductIds([]);
    setSubmitError('');
  };

  const toggleProductSelection = (productId) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSelectAllProducts = () => {
    if (selectedProductIds.length === companyProducts.length) {
      setSelectedProductIds([]);
    } else {
      setSelectedProductIds(companyProducts.map((p) => p._id));
    }
  };

  const appendProductsToItems = (pickedProducts) => {
    if (!pickedProducts.length) return;
    const newRows = pickedProducts.map((p) => ({
      productId: p._id,
      description: p.name,
      quantity: 1,
      unitRate: p.unitRate,
    }));

    setForm((prev) => {
      const hasOnlyBlankStarter =
        prev.items.length === 1 &&
        !prev.items[0].description.trim() &&
        (prev.items[0].unitRate === '' || prev.items[0].unitRate === null);

      return {
        ...prev,
        items: hasOnlyBlankStarter ? newRows : [...prev.items, ...newRows],
      };
    });
    setItemErrors([]);
    setErrors((prev) => {
      if (!prev.items) return prev;
      const next = { ...prev };
      delete next.items;
      return next;
    });
  };

  const handleAddSelectedProducts = () => {
    const picked = companyProducts.filter((p) => selectedProductIds.includes(p._id));
    appendProductsToItems(picked);
    setSelectedProductIds([]);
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
    setForm(createInitialState(null, preselectedCompanyId));
    setSelectedProductIds([]);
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
      companyId: form.companyId || null,
      customerName: form.customerName.trim(),
      quotationDate: form.quotationDate,
      items: form.items.map((item) => ({
        ...(item.productId ? { productId: item.productId } : {}),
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
            Select a company to pick its products, or add custom line items, discount &amp; GST.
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
        <div className="company-picker-panel">
          <div className="company-picker-top">
            <div className="form-field" style={{ flex: 1 }}>
              <label htmlFor="quotationCompany">Select Company (Optional)</label>
              <select
                id="quotationCompany"
                value={form.companyId}
                onChange={(e) => handleCompanySelect(e.target.value)}
              >
                <option value="">-- Custom / No Company Selected --</option>
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.contactNo})
                  </option>
                ))}
              </select>
            </div>
            {companies.length === 0 && onOpenCompaniesTab && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={onOpenCompaniesTab}
              >
                + Add Companies
              </button>
            )}
          </div>

          {selectedCompany && (
            <div className="selected-company-box">
              <div className="selected-company-info">
                <strong>{selectedCompany.name}</strong>
                <span className="muted-small">
                  {selectedCompany.address} • Contact: {selectedCompany.contactNo}
                  {selectedCompany.gstin ? ` • GSTIN: ${selectedCompany.gstin}` : ''}
                </span>
              </div>

              <div className="company-products-picker">
                <div className="picker-header-row">
                  <span className="picker-title">
                    Company Products ({companyProducts.length})
                  </span>
                  <div className="picker-actions">
                    {companyProducts.length > 0 && (
                      <>
                        <button
                          type="button"
                          className="btn btn-secondary btn-xs"
                          onClick={handleSelectAllProducts}
                        >
                          {selectedProductIds.length === companyProducts.length
                            ? 'Unselect All'
                            : 'Select All'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-xs"
                          disabled={selectedProductIds.length === 0}
                          onClick={handleAddSelectedProducts}
                        >
                          Add Selected ({selectedProductIds.length})
                        </button>
                      </>
                    )}
                    {onOpenProductsTab && (
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => onOpenProductsTab(selectedCompany._id)}
                      >
                        + Manage Products
                      </button>
                    )}
                  </div>
                </div>

                {companyProducts.length === 0 ? (
                  <p className="muted-small" style={{ margin: '6px 0 0' }}>
                    No products added for {selectedCompany.name} yet. Click &ldquo;+ Manage Products&rdquo; to add them.
                  </p>
                ) : (
                  <div className="product-chips-list">
                    {companyProducts.map((product) => {
                      const checked = selectedProductIds.includes(product._id);
                      return (
                        <div
                          key={product._id}
                          className={`product-pick-row ${checked ? 'is-checked' : ''}`}
                        >
                          <label className="product-pick-label">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProductSelection(product._id)}
                            />
                            <span>
                              <strong>{product.name}</strong>
                              <span className="muted-small">
                                {' '}
                                — {formatINR(product.unitRate)} / {product.unit || 'Unit'}
                              </span>
                            </span>
                          </label>
                          <button
                            type="button"
                            className="btn btn-outline btn-xs"
                            onClick={() => appendProductsToItems([product])}
                          >
                            + Add
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="form-grid-2">
          <div className="form-field">
            <div className="label-with-helper">
              <label htmlFor="customerName">
                Customer Name <span className="required">*</span>
              </label>
              {selectedCompany && (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => handleFieldChange('customerName', selectedCompany.name)}
                >
                  Use company name
                </button>
              )}
            </div>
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
            + Add Custom Item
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
                    No items added. Select products above or click &ldquo;+ Add Custom Item&rdquo;.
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
