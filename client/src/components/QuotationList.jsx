import { useMemo, useState } from 'react';
import { formatINR } from '../utils/calculations.js';

export default function QuotationList({
  quotations,
  loading,
  selectedId,
  onSelect,
  onEdit,
  onDelete,
  deletingId,
}) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return quotations;
    return quotations.filter(
      (q) =>
        q.customerName.toLowerCase().includes(query) ||
        q.quotationNumber.toLowerCase().includes(query) ||
        (q.companySnapshot?.name || '').toLowerCase().includes(query)
    );
  }, [quotations, search]);

  return (
    <aside className="card saved-list-card no-print">
      <div className="card-header">
        <div>
          <h2>Saved Quotations</h2>
          <p className="muted-text">
            {quotations.length} {quotations.length === 1 ? 'quotation' : 'quotations'} stored in MongoDB
          </p>
        </div>
      </div>

      <div className="search-box">
        <input
          type="search"
          aria-label="Search saved quotations"
          placeholder="Search customer or QT#..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="list-placeholder">Loading saved quotations...</div>
      ) : filtered.length === 0 ? (
        <div className="list-placeholder">
          {quotations.length === 0
            ? 'No quotations saved yet. Create and save one on the left.'
            : 'No matching quotations found.'}
        </div>
      ) : (
        <ul className="quotation-list">
          {filtered.map((q) => {
            const isSelected = q._id === selectedId;
            return (
              <li
                key={q._id}
                className={`quotation-list-item ${isSelected ? 'is-selected' : ''}`}
              >
                <button
                  type="button"
                  className="quotation-item-main"
                  onClick={() => onSelect(q._id)}
                >
                  <div className="quotation-item-top">
                    <span className="qt-number">{q.quotationNumber}</span>
                    <span className="qt-total tabular-num">
                      {formatINR(q.grandTotal)}
                    </span>
                  </div>
                  <div className="qt-customer">{q.customerName}</div>
                  {q.companySnapshot?.name && (
                    <div className="qt-company-tag">{q.companySnapshot.name}</div>
                  )}
                  <div className="qt-meta">
                    <span>Date: {q.quotationDate}</span>
                    <span>
                      {q.items?.length || 0}{' '}
                      {(q.items?.length || 0) === 1 ? 'item' : 'items'} • GST {q.gstRate}%
                    </span>
                  </div>
                </button>

                <div className="quotation-item-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={() => onSelect(q._id)}
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-xs"
                    onClick={() => onEdit(q)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-xs"
                    disabled={deletingId === q._id}
                    onClick={() => onDelete(q)}
                  >
                    {deletingId === q._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
