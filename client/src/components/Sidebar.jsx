import { IconBuilding, IconFileText, IconPackage, IconPlus } from './Icons.jsx';

export default function Sidebar({
  activeTab,
  onSelectTab,
  onNewQuotation,
  counts = { quotations: 0, companies: 0, products: 0 },
}) {
  const navItems = [
    {
      id: 'quotations',
      label: 'Quotations',
      sublabel: 'Create & manage quotes',
      count: counts.quotations,
      Icon: IconFileText,
    },
    {
      id: 'companies',
      label: 'Companies',
      sublabel: 'Name, address & contact',
      count: counts.companies,
      Icon: IconBuilding,
    },
    {
      id: 'products',
      label: 'Products',
      sublabel: 'Company product catalog',
      count: counts.products,
      Icon: IconPackage,
    },
  ];

  return (
    <aside className="app-sidebar no-print" aria-label="Main navigation">
      <div>
        <div className="sidebar-brand">
          <div className="sidebar-logo">Q</div>
          <div>
            <div className="sidebar-title">QuoteFlow</div>
            <div className="sidebar-subtitle">Quotation &amp; Catalog Suite</div>
          </div>
        </div>

        <button
          type="button"
          className="sidebar-cta-btn"
          onClick={onNewQuotation}
        >
          <IconPlus size={16} />
          <span>New Quotation</span>
        </button>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav-list">
          {navItems.map(({ id, label, sublabel, count, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                className={`sidebar-nav-btn ${active ? 'is-active' : ''}`}
                onClick={() => onSelectTab(id)}
                aria-current={active ? 'page' : undefined}
              >
                <div className="sidebar-nav-left">
                  <span className="sidebar-nav-icon">
                    <Icon size={17} />
                  </span>
                  <div className="sidebar-nav-text">
                    <span className="sidebar-nav-label">{label}</span>
                    <span className="sidebar-nav-sub">{sublabel}</span>
                  </div>
                </div>
                <span className="sidebar-count-pill">{count}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="sidebar-status-dot" />
        <div>
          <div className="sidebar-footer-title">MongoDB Synced</div>
          <div className="sidebar-footer-sub">INR • GST Ready (0–18%)</div>
        </div>
      </div>
    </aside>
  );
}
