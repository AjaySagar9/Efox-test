import { formatINR } from '../utils/calculations.js';
import { IconArrowLeft, IconEdit, IconMapPin, IconPhone, IconPrinter, IconTrash } from './Icons.jsx';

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
          <IconArrowLeft size={15} />
          <span>New Quotation</span>
        </button>
        <div className="detail-toolbar-right">
          <button type="button" className="btn btn-outline" onClick={handlePrint}>
            <IconPrinter size={15} />
            <span>Print Quotation</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onEdit(quotation)}
          >
            <IconEdit size={15} />
            <span>Edit</span>
          </button>
          <button
            type="button"
            className="btn btn-danger-ghost"
            disabled={deleting}
            onClick={() => onDelete(quotation)}
          >
            <IconTrash size={15} />
            <span>{deleting ? 'Deleting...' : 'Delete'}</span>
          </button>
        </div>
      </div>

      <div className="printable-sheet">
        <div className="invoice-doc-header">
          <div className="invoice-brand-col">
            <span className="badge">COMMERCIAL QUOTATION</span>
            <h2>{quotation.companySnapshot?.name || 'Service Quotation'}</h2>
            {quotation.companySnapshot?.name && (
              <div className="invoice-company-contact">
                {quotation.companySnapshot.address && (
                  <span>
                    <IconMapPin size={13} /> {quotation.companySnapshot.address}
                  </span>
                )}
                {quotation.companySnapshot.contactNo && (
                  <span>
                    <IconPhone size={13} /> {quotation.companySnapshot.contactNo}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="invoice-meta-box">
            <div className="invoice-meta-row">
              <span>Quotation No.</span>
              <strong>{quotation.quotationNumber}</strong>
            </div>
            <div className="invoice-meta-row">
              <span>Quotation Date</span>
              <strong>{quotation.quotationDate}</strong>
            </div>
            <div className="invoice-meta-row">
              <span>Currency</span>
              <strong>INR (₹)</strong>
            </div>
          </div>
        </div>

        <div className={`parties-grid ${quotation.companySnapshot?.name ? 'two-cols' : ''}`}>
          {quotation.companySnapshot?.name && (
            <div className="customer-block">
              <span className="meta-label">Issued By (Company)</span>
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
            <span className="meta-label">Prepared For (Customer)</span>
            <div className="customer-name-large">{quotation.customerName}</div>
            <div className="party-subdetails">
              <div>
                Saved:{' '}
                {quotation.createdAt
                  ? new Date(quotation.createdAt).toLocaleString('en-IN')
                  : '-'}
              </div>
            </div>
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
                  <td className="row-index-muted">{idx + 1}</td>
                  <td>
                    <strong>{item.description}</strong>
                  </td>
                  <td className="text-right tabular-num">{item.quantity}</td>
                  <td className="text-right tabular-num">
                    {formatINR(item.unitRate)}
                  </td>
                  <td className="text-right tabular-num amount-strong">
                    {formatINR(item.lineAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="detail-bottom-grid">
          <div className="invoice-notes-box">
            <span className="meta-label">Calculation &amp; Tax Notes</span>
            <p className="muted-small" style={{ margin: '6px 0 0' }}>
              Subtotal is the sum of line item amounts (Qty × Unit Rate). GST ({quotation.gstRate}%)
              is applied on Taxable Amount after deducting quotation-level discount.
            </p>
          </div>

          <div className="summary-box summary-box-elevated">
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
