import { useEffect, useMemo, useState } from 'react';
import { formatINR } from '../utils/calculations.js';
import { IconEdit, IconPlus, IconSearch, IconTrash } from './Icons.jsx';

function createEmptyProductRow() {
  return {
    name: '',
    unitRate: '',
    unit: 'Unit',
    description: '',
  };
}

export default function ProductsManager({
  companies,
  products,
  loading,
  selectedCompanyId,
  onSelectCompanyId,
  onAddProductsBatch,
  onUpdateProduct,
  onDeleteProduct,
  onGoToCompanies,
}) {
  const [companyId, setCompanyId] = useState(selectedCompanyId || '');
  const [rows, setRows] = useState([createEmptyProductRow()]);
  const [rowErrors, setRowErrors] = useState([]);
  const [companyError, setCompanyError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState({
    companyId: '',
    name: '',
    unitRate: '',
    unit: 'Unit',
    description: '',
  });
  const [editErrors, setEditErrors] = useState({});

  const [filterCompanyId, setFilterCompanyId] = useState(selectedCompanyId || 'all');
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (selectedCompanyId) {
      setCompanyId(selectedCompanyId);
      setFilterCompanyId(selectedCompanyId);
    } else if (!companyId && companies.length > 0) {
      setCompanyId(companies[0]._id);
    }
  }, [selectedCompanyId, companies, companyId]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((p) => {
      const pCompanyId = p.companyId?._id || p.companyId;
      if (filterCompanyId !== 'all' && pCompanyId !== filterCompanyId) {
        return false;
      }
      if (!query) return true;
      const companyName = p.companyId?.name || '';
      return (
        p.name.toLowerCase().includes(query) ||
        companyName.toLowerCase().includes(query) ||
        (p.description || '').toLowerCase().includes(query)
      );
    });
  }, [products, filterCompanyId, search]);

  const handleRowChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
    setRowErrors((prev) => {
      if (!prev[index]?.[field]) return prev;
      const next = [...prev];
      next[index] = { ...next[index] };
      delete next[index][field];
      return next;
    });
    setSubmitError('');
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, createEmptyProductRow()]);
  };

  const handleRemoveRow = (index) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, idx) => idx !== index));
    setRowErrors((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleBatchSubmit = async (e) => {
    e.preventDefault();
    setCompanyError('');
    setSubmitError('');

    if (!companyId) {
      setCompanyError('Please select a company first.');
      setSubmitError('Select a company to add products.');
      return;
    }

    const nextRowErrors = [];
    rows.forEach((row, idx) => {
      const err = {};
      if (!row.name.trim()) {
        err.name = 'Product name is required.';
      }
      const rate = row.unitRate === '' ? null : Number(row.unitRate);
      if (rate === null || !Number.isFinite(rate) || rate < 0) {
        err.unitRate = 'Unit rate must be 0 or greater.';
      }
      nextRowErrors[idx] = err;
    });

    if (nextRowErrors.some((err) => Object.keys(err).length > 0)) {
      setRowErrors(nextRowErrors);
      setSubmitError('Please fix the highlighted product rows.');
      return;
    }

    setSaving(true);
    try {
      const payload = rows.map((r) => ({
        name: r.name.trim(),
        unitRate: Number(r.unitRate),
        unit: r.unit.trim() || 'Unit',
        description: r.description.trim(),
      }));
      await onAddProductsBatch(companyId, payload);
      setRows([createEmptyProductRow()]);
      setRowErrors([]);
      setFilterCompanyId(companyId);
      onSelectCompanyId(companyId);
    } catch (err) {
      if (err.rowErrors) setRowErrors(err.rowErrors);
      if (err.errors?.companyId) setCompanyError(err.errors.companyId);
      setSubmitError(err.message || 'Unable to save products.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (product) => {
    setEditingProduct(product);
    setEditForm({
      companyId: product.companyId?._id || product.companyId || '',
      name: product.name || '',
      unitRate: product.unitRate ?? '',
      unit: product.unit || 'Unit',
      description: product.description || '',
    });
    setEditErrors({});
    setSubmitError('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!editForm.companyId) errs.companyId = 'Select a company.';
    if (!editForm.name.trim()) errs.name = 'Product name is required.';
    const rate = editForm.unitRate === '' ? null : Number(editForm.unitRate);
    if (rate === null || !Number.isFinite(rate) || rate < 0) {
      errs.unitRate = 'Unit rate must be 0 or greater.';
    }
    if (Object.keys(errs).length > 0) {
      setEditErrors(errs);
      return;
    }

    setSaving(true);
    try {
      await onUpdateProduct(editingProduct._id, {
        companyId: editForm.companyId,
        name: editForm.name.trim(),
        unitRate: Number(editForm.unitRate),
        unit: editForm.unit.trim() || 'Unit',
        description: editForm.description.trim(),
      });
      setEditingProduct(null);
    } catch (err) {
      if (err.errors) setEditErrors(err.errors);
      setSubmitError(err.message || 'Failed to update product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(`Delete product "${product.name}"?`);
    if (!confirmed) return;
    setDeletingId(product._id);
    try {
      await onDeleteProduct(product);
      if (editingProduct?._id === product._id) {
        setEditingProduct(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="tab-grid">
      {companies.length === 0 ? (
        <section className="card">
          <div className="list-placeholder">
            <p style={{ margin: '0 0 12px' }}>
              You need at least one company before adding company products.
            </p>
            <button type="button" className="btn btn-primary" onClick={onGoToCompanies}>
              + Go to Companies Tab
            </button>
          </div>
        </section>
      ) : editingProduct ? (
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Edit Product: {editingProduct.name}</h2>
              <p className="muted-text">Update product details or move it to another company.</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditingProduct(null)}
              disabled={saving}
            >
              Cancel Edit
            </button>
          </div>

          <form onSubmit={handleEditSubmit} noValidate>
            <div className="form-grid-2-equal">
              <div className="form-field">
                <label htmlFor="editProdCompany">Company *</label>
                <select
                  id="editProdCompany"
                  value={editForm.companyId}
                  onChange={(e) => setEditForm((p) => ({ ...p, companyId: e.target.value }))}
                  className={editErrors.companyId ? 'input-error' : ''}
                >
                  <option value="">Select company...</option>
                  {companies.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {editErrors.companyId && <span className="field-error">{editErrors.companyId}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="editProdName">Product / Service Name *</label>
                <input
                  id="editProdName"
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                  className={editErrors.name ? 'input-error' : ''}
                />
                {editErrors.name && <span className="field-error">{editErrors.name}</span>}
              </div>
            </div>

            <div className="form-grid-2-equal" style={{ marginTop: '14px', marginBottom: '18px' }}>
              <div className="form-field">
                <label htmlFor="editProdRate">Unit Rate (INR) *</label>
                <input
                  id="editProdRate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.unitRate}
                  onChange={(e) => setEditForm((p) => ({ ...p, unitRate: e.target.value }))}
                  className={editErrors.unitRate ? 'input-error' : ''}
                />
                {editErrors.unitRate && <span className="field-error">{editErrors.unitRate}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="editProdUnit">Unit Label</label>
                <input
                  id="editProdUnit"
                  type="text"
                  placeholder="e.g. Unit, Hrs, Pcs"
                  value={editForm.unit}
                  onChange={(e) => setEditForm((p) => ({ ...p, unit: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Updating...' : 'Update Product'}
              </button>
            </div>
          </form>
        </section>
      ) : (
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Add Multiple Products to a Company</h2>
              <p className="muted-text">
                Choose a company and add one or more products/services with INR rates.
              </p>
            </div>
          </div>

          {submitError && (
            <div className="alert alert-error" role="alert">
              {submitError}
            </div>
          )}

          <form onSubmit={handleBatchSubmit} noValidate>
            <div className="form-field" style={{ maxWidth: '420px', marginBottom: '18px' }}>
              <label htmlFor="targetCompanySelect">
                Select Company <span className="required">*</span>
              </label>
              <select
                id="targetCompanySelect"
                value={companyId}
                onChange={(e) => {
                  setCompanyId(e.target.value);
                  onSelectCompanyId(e.target.value);
                  setCompanyError('');
                  setSubmitError('');
                }}
                className={companyError ? 'input-error' : ''}
              >
                <option value="">-- Choose Company --</option>
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.contactNo})
                  </option>
                ))}
              </select>
              {companyError && <span className="field-error">{companyError}</span>}
            </div>

            <div className="section-heading-row">
              <h3>Product Rows</h3>
              <button type="button" className="btn btn-outline" onClick={handleAddRow}>
                <IconPlus size={15} />
                <span>Add Another Product</span>
              </button>
            </div>

            <div className="table-wrap">
              <table className="items-table">
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}>#</th>
                    <th>Product / Service Name</th>
                    <th style={{ width: '160px' }}>Unit Rate (INR)</th>
                    <th style={{ width: '120px' }}>Unit</th>
                    <th style={{ width: '190px' }}>Notes (Optional)</th>
                    <th style={{ width: '85px' }} className="text-center">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => {
                    const err = rowErrors[idx] || {};
                    return (
                      <tr key={idx}>
                        <td className="row-index">{idx + 1}</td>
                        <td>
                          <input
                            type="text"
                            placeholder="e.g. Cloud Hosting Setup"
                            value={row.name}
                            onChange={(e) => handleRowChange(idx, 'name', e.target.value)}
                            className={err.name ? 'input-error' : ''}
                          />
                          {err.name && <span className="field-error">{err.name}</span>}
                        </td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0.00"
                            value={row.unitRate}
                            onChange={(e) => handleRowChange(idx, 'unitRate', e.target.value)}
                            className={err.unitRate ? 'input-error' : ''}
                          />
                          {err.unitRate && <span className="field-error">{err.unitRate}</span>}
                        </td>
                        <td>
                          <input
                            type="text"
                            placeholder="Unit / Hrs"
                            value={row.unit}
                            onChange={(e) => handleRowChange(idx, 'unit', e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            placeholder="Optional info"
                            value={row.description}
                            onChange={(e) => handleRowChange(idx, 'description', e.target.value)}
                          />
                        </td>
                        <td className="text-center">
                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-sm"
                            disabled={rows.length <= 1}
                            onClick={() => handleRemoveRow(idx)}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : rows.length > 1
                  ? `Save ${rows.length} Products`
                  : 'Save Product'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Company Product Catalog ({filteredProducts.length})</h2>
            <p className="muted-text">All saved products grouped/filtered by company.</p>
          </div>
          <div className="catalog-filters">
            <select
              aria-label="Filter products by company"
              value={filterCompanyId}
              onChange={(e) => setFilterCompanyId(e.target.value)}
            >
              <option value="all">All Companies</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="search"
              aria-label="Search products"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="list-placeholder">Loading products...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="list-placeholder">
            No products found for this selection. Add products using the form above.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="items-table">
              <thead>
                <tr>
                  <th>Product / Service</th>
                  <th>Company</th>
                  <th className="text-right">Unit Rate (INR)</th>
                  <th>Unit</th>
                  <th className="text-center" style={{ width: '140px' }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <strong>{p.name}</strong>
                      {p.description && <div className="muted-small">{p.description}</div>}
                    </td>
                    <td>
                      <span className="company-pill">{p.companyId?.name || 'Unknown Company'}</span>
                    </td>
                    <td className="text-right tabular-num amount-strong">{formatINR(p.unitRate)}</td>
                    <td>{p.unit || 'Unit'}</td>
                    <td className="text-center">
                      <div className="inline-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-xs"
                          onClick={() => startEdit(p)}
                        >
                          <IconEdit size={13} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-xs"
                          disabled={deletingId === p._id}
                          onClick={() => handleDelete(p)}
                        >
                          <IconTrash size={13} />
                          <span>{deletingId === p._id ? '...' : 'Delete'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
