import { formatINR } from '../utils/calculations.js';

export default function QuotationDetail({
  quotation,
  loading,
  onEdit,
  onDelete,
  onCreateNew,
  deleting,
}) {
  if (loading) {
    return (
      <section className="card">
        <div className="list-placeholder">Loading quotation details...</div>
      </section>
    );
  }

  if (!quotation) {
    return null;
  }

  const handlePrint = () => {
    window.print();
  };

  return (
    <section className="card detail-card">
      <div className="detail-toolbar no-print">
        <button type="button" className="btn btn-secondary" onClick={onCreateNew}>
          ← New Quotation
        </button>
        <div className="detail-toolbar-right">
          <button type="button" className="btn btn-outline" onClick={handlePrint}>
            Print Quotation
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onEdit(quotation)}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn btn-danger-ghost"
            disabled={deleting}
            onClick={() => onDelete(quotation)}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>

      <div className="printable-sheet">
        <div className="detail-banner">
          <div>
            <span className="badge">QUOTATION</span>
            <h2>{quotation.quotationNumber}</h2>
          </div>
          <div className="detail-dates">
            <div>
              <span className="meta-label">Quotation Date</span>
              <strong>{quotation.quotationDate}</strong>
            </div>
            <div>
              <span className="meta-label">Saved On</span>
              <span>
                {quotation.createdAt
                  ? new Date(quotation.createdAt).toLocaleString('en-IN')
                  : '-'}
              </span>
            </div>
          </div>
        </div>

        <div className={`parties-grid ${quotation.companySnapshot?.name ? 'two-cols' : ''}`}>
          {quotation.companySnapshot?.name && (
            <div className="customer-block">
              <span className="meta-label">Company</span>
              <div className="customer-name-large">{quotation.companySnapshot.name}</div>
              <div className="party-subdetails">
                {quotation.companySnapshot.address && (
                  <div>{quotation.companySnapshot.address}</div>
                )}
                {quotation.companySnapshot.contactNo && (
                  <div>Contact: {quotation.companySnapshot.contactNo}</div>
                )}
                {quotation.companySnapshot.email && (
                  <div>Email: {quotation.companySnapshot.email}</div>
                )}
                {quotation.companySnapshot.gstin && (
                  <div>GSTIN: {quotation.companySnapshot.gstin}</div>
                )}
              </div>
            </div>
          )}

          <div className="customer-block">
            <span className="meta-label">Prepared For</span>
            <div className="customer-name-large">{quotation.customerName}</div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="items-table detail-table">
            <thead>
              <tr>
                <th style={{ width: '48px' }}>#</th>
                <th>Product / Service Description</th>
                <th className="text-right" style={{ width: '100px' }}>
                  Qty
                </th>
                <th className="text-right" style={{ width: '150px' }}>
                  Unit Rate (INR)
                </th>
                <th className="text-right" style={{ width: '160px' }}>
                  Amount (INR)
                </th>
              </tr>
            </thead>
            <tbody>
              {quotation.items.map((item, idx) => (
                <tr key={item._id || idx}>
                  <td>{idx + 1}</td>
                  <td>{item.description}</td>
                  <td className="text-right tabular-num">{item.quantity}</td>
                  <td className="text-right tabular-num">
                    {formatINR(item.unitRate)}
                  </td>
                  <td className="text-right tabular-num">
                    {formatINR(item.lineAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="detail-summary-wrap">
          <div className="summary-box">
            <div className="summary-row">
              <span>Subtotal</span>
              <span className="tabular-num">{formatINR(quotation.subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Discount</span>
              <span className="tabular-num discount-val">
                - {formatINR(quotation.discount)}
              </span>
            </div>
            <div className="summary-row">
              <span>Taxable Amount</span>
              <span className="tabular-num">
                {formatINR(quotation.taxableAmount)}
              </span>
            </div>
            <div className="summary-row">
              <span>GST ({quotation.gstRate}%)</span>
              <span className="tabular-num">{formatINR(quotation.gstAmount)}</span>
            </div>
            <div className="summary-row summary-grand-total">
              <span>Grand Total</span>
              <span className="tabular-num">{formatINR(quotation.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
