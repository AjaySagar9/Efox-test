import { useMemo, useState } from 'react';

const EMPTY_COMPANY = {
  name: '',
  contactNo: '',
  address: '',
  email: '',
  gstin: '',
};

export default function CompaniesManager({
  companies,
  loading,
  onSaveCompany,
  onDeleteCompany,
  onOpenCompanyProducts,
  onStartQuotationWithCompany,
}) {
  const [form, setForm] = useState(EMPTY_COMPANY);
  const [editingCompany, setEditingCompany] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.contactNo.toLowerCase().includes(q)
    );
  }, [companies, search]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setSubmitError('');
  };

  const resetForm = () => {
    setForm(EMPTY_COMPANY);
    setEditingCompany(null);
    setErrors({});
    setSubmitError('');
  };

  const startEdit = (company) => {
    setEditingCompany(company);
    setForm({
      name: company.name || '',
      contactNo: company.contactNo || '',
      address: company.address || '',
      email: company.email || '',
      gstin: company.gstin || '',
    });
    setErrors({});
    setSubmitError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Company name is required.';
    if (!form.address.trim()) nextErrors.address = 'Company address is required.';
    if (!form.contactNo.trim()) {
      nextErrors.contactNo = 'Contact number is required.';
    } else if (!/^[+\d\s()-]{6,20}$/.test(form.contactNo.trim())) {
      nextErrors.contactNo = 'Enter a valid contact number (6–20 characters).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitError('Please fix the highlighted company fields.');
      return;
    }

    setSaving(true);
    setSubmitError('');
    try {
      await onSaveCompany(
        {
          name: form.name.trim(),
          address: form.address.trim(),
          contactNo: form.contactNo.trim(),
          email: form.email.trim(),
          gstin: form.gstin.trim(),
        },
        editingCompany?._id
      );
      resetForm();
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setSubmitError(err.message || 'Unable to save company.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (company) => {
    const confirmed = window.confirm(
      `Delete "${company.name}"? Any products linked to this company will also be removed.`
    );
    if (!confirmed) return;
    setDeletingId(company._id);
    try {
      await onDeleteCompany(company);
      if (editingCompany?._id === company._id) {
        resetForm();
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="tab-grid">
      <section className="card">
        <div className="card-header">
          <div>
            <h2>{editingCompany ? `Edit Company: ${editingCompany.name}` : 'Add New Company'}</h2>
            <p className="muted-text">
              Save multiple companies with their address and contact details, then add products for each.
            </p>
          </div>
          {editingCompany && (
            <button type="button" className="btn btn-secondary" onClick={resetForm} disabled={saving}>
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
          <div className="form-grid-2-equal">
            <div className="form-field">
              <label htmlFor="companyName">
                Company Name <span className="required">*</span>
              </label>
              <input
                id="companyName"
                type="text"
                placeholder="e.g. Apex Tech Solutions Pvt Ltd"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className={errors.name ? 'input-error' : ''}
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="companyContact">
                Contact No. <span className="required">*</span>
              </label>
              <input
                id="companyContact"
                type="text"
                placeholder="e.g. +91 98765 43210"
                value={form.contactNo}
                onChange={(e) => handleChange('contactNo', e.target.value)}
                className={errors.contactNo ? 'input-error' : ''}
              />
              {errors.contactNo && <span className="field-error">{errors.contactNo}</span>}
            </div>
          </div>

          <div className="form-field" style={{ marginBottom: '16px' }}>
            <label htmlFor="companyAddress">
              Address <span className="required">*</span>
            </label>
            <textarea
              id="companyAddress"
              rows={2}
              placeholder="e.g. 2nd Floor, Civil Lines, Bareilly, UP 243001"
              value={form.address}
              onChange={(e) => handleChange('address', e.target.value)}
              className={errors.address ? 'input-error' : ''}
            />
            {errors.address && <span className="field-error">{errors.address}</span>}
          </div>

          <div className="form-grid-2-equal" style={{ marginBottom: '18px' }}>
            <div className="form-field">
              <label htmlFor="companyEmail">Email (Optional)</label>
              <input
                id="companyEmail"
                type="email"
                placeholder="e.g. billing@apextech.in"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="companyGstin">GSTIN (Optional)</label>
              <input
                id="companyGstin"
                type="text"
                placeholder="e.g. 09ABCDE1234F1Z5"
                value={form.gstin}
                onChange={(e) => handleChange('gstin', e.target.value)}
              />
            </div>
          </div>

          <div className="form-actions">
            {!editingCompany && (
              <button type="button" className="btn btn-secondary" onClick={resetForm} disabled={saving}>
                Clear
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingCompany ? 'Update Company' : 'Add Company'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Saved Companies ({companies.length})</h2>
            <p className="muted-text">Click Manage Products to add items or Create Quotation directly.</p>
          </div>
          <div style={{ width: '260px', maxWidth: '100%' }}>
            <input
              type="search"
              aria-label="Search companies"
              placeholder="Search company, phone, city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="list-placeholder">Loading companies...</div>
        ) : filtered.length === 0 ? (
          <div className="list-placeholder">
            {companies.length === 0
              ? 'No companies added yet. Use the form above to add your first company.'
              : 'No matching companies found.'}
          </div>
        ) : (
          <div className="entity-cards-grid">
            {filtered.map((company) => (
              <article key={company._id} className="entity-card">
                <div className="entity-card-top">
                  <div>
                    <h3>{company.name}</h3>
                    <span className="company-pill">
                      {company.productCount || 0}{' '}
                      {(company.productCount || 0) === 1 ? 'Product' : 'Products'}
                    </span>
                  </div>
                </div>

                <div className="entity-card-meta">
                  <div>
                    <strong>Contact:</strong> {company.contactNo}
                  </div>
                  <div>
                    <strong>Address:</strong> {company.address}
                  </div>
                  {company.email && (
                    <div>
                      <strong>Email:</strong> {company.email}
                    </div>
                  )}
                  {company.gstin && (
                    <div>
                      <strong>GSTIN:</strong> {company.gstin}
                    </div>
                  )}
                </div>

                <div className="entity-card-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={() => onOpenCompanyProducts(company._id)}
                  >
                    Manage Products
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-xs"
                    onClick={() => onStartQuotationWithCompany(company._id)}
                  >
                    Create Quotation
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-xs"
                    onClick={() => startEdit(company)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-xs"
                    disabled={deletingId === company._id}
                    onClick={() => handleDelete(company)}
                  >
                    {deletingId === company._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
