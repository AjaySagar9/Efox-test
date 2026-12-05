export default function Sidebar({
  activeTab,
  onSelectTab,
  counts = { quotations: 0, companies: 0, products: 0 },
}) {
  const navItems = [
    {
      id: 'quotations',
      label: 'Quotations',
      sublabel: 'Create & manage quotes',
      count: counts.quotations,
    },
    {
      id: 'companies',
      label: 'Companies',
      sublabel: 'Name, address & contact',
      count: counts.companies,
    },
    {
      id: 'products',
      label: 'Products',
      sublabel: 'Company product catalog',
      count: counts.products,
    },
  ];

  return (
    <nav className="app-sidebar no-print" aria-label="Main navigation">
      <div className="sidebar-brand">
        <div className="sidebar-logo">MQ</div>
        <div>
          <div className="sidebar-title">Mini Quotation</div>
          <div className="sidebar-subtitle">Management Workspace</div>
        </div>
      </div>

      <div className="sidebar-nav-list">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-nav-btn ${active ? 'is-active' : ''}`}
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              <div className="sidebar-nav-text">
                <span className="sidebar-nav-label">{item.label}</span>
                <span className="sidebar-nav-sub">{item.sublabel}</span>
              </div>
              <span className="sidebar-count-pill">{item.count}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
