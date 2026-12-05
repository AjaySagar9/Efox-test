import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createQuotation,
  deleteQuotation,
  fetchQuotationById,
  fetchQuotations,
  updateQuotation,
} from './api/quotations.js';
import {
  createCompany,
  deleteCompany,
  fetchCompanies,
  updateCompany,
} from './api/companies.js';
import {
  createProductsBatch,
  deleteProduct,
  fetchProducts,
  updateProduct,
} from './api/products.js';
import { formatINR } from './utils/calculations.js';
import CompaniesManager from './components/CompaniesManager.jsx';
import { IconBuilding, IconFileText, IconPackage, IconPlus } from './components/Icons.jsx';
import ProductsManager from './components/ProductsManager.jsx';
import QuotationDetail from './components/QuotationDetail.jsx';
import QuotationForm from './components/QuotationForm.jsx';
import QuotationList from './components/QuotationList.jsx';
import Sidebar from './components/Sidebar.jsx';

function getQuotationIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('quotation');
}

function setQuotationIdInUrl(id) {
  const url = new URL(window.location.href);
  if (id) {
    url.searchParams.set('quotation', id);
  } else {
    url.searchParams.delete('quotation');
  }
  window.history.pushState({}, '', url);
}

export default function App() {
  const [activeTab, setActiveTab] = useState('quotations'); // 'quotations' | 'companies' | 'products'

  const [quotations, setQuotations] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [products, setProducts] = useState([]);

  const [listLoading, setListLoading] = useState(true);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [selectedQuotation, setSelectedQuotation] = useState(null);
  const [editingQuotation, setEditingQuotation] = useState(null);
  const [mode, setMode] = useState('create'); // 'create' | 'edit' | 'view'

  const [selectedCompanyForProducts, setSelectedCompanyForProducts] = useState('');
  const [preselectedCompanyForQuote, setPreselectedCompanyForQuote] = useState('');
  const [banner, setBanner] = useState(null);

  const totalQuotedValue = useMemo(
    () => quotations.reduce((sum, q) => sum + (Number(q.grandTotal) || 0), 0),
    [quotations]
  );

  const loadQuotations = useCallback(async () => {
    setListLoading(true);
    try {
      const list = await fetchQuotations();
      setQuotations(list);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.message || 'Failed to load saved quotations from server.',
      });
    } finally {
      setListLoading(false);
    }
  }, []);

  const loadCompanies = useCallback(async () => {
    setCompaniesLoading(true);
    try {
      const list = await fetchCompanies();
      setCompanies(list);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.message || 'Failed to load companies.',
      });
    } finally {
      setCompaniesLoading(false);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const list = await fetchProducts();
      setProducts(list);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.message || 'Failed to load products.',
      });
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const openQuotationById = useCallback(async (id, updateUrl = true) => {
    if (!id) return;
    setActiveTab('quotations');
    setDetailLoading(true);
    setEditingQuotation(null);
    setMode('view');
    if (updateUrl) {
      setQuotationIdInUrl(id);
    }
    try {
      const fullQuotation = await fetchQuotationById(id);
      setSelectedQuotation(fullQuotation);
    } catch (err) {
      setSelectedQuotation(null);
      setMode('create');
      setQuotationIdInUrl(null);
      setBanner({
        type: 'error',
        text: err.message || 'Could not load the selected quotation.',
      });
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuotations();
    loadCompanies();
    loadProducts();
    const initialId = getQuotationIdFromUrl();
    if (initialId) {
      openQuotationById(initialId, false);
    }
  }, [loadQuotations, loadCompanies, loadProducts, openQuotationById]);

  useEffect(() => {
    const handlePopState = () => {
      const id = getQuotationIdFromUrl();
      if (id) {
        openQuotationById(id, false);
      } else {
        setSelectedQuotation(null);
        setEditingQuotation(null);
        setMode('create');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [openQuotationById]);

  const handleSaveQuotation = async (payload, existingId) => {
    setSaving(true);
    setBanner(null);
    try {
      let saved;
      if (existingId) {
        saved = await updateQuotation(existingId, payload);
        setBanner({
          type: 'success',
          text: `Quotation ${saved.quotationNumber} updated successfully.`,
        });
      } else {
        saved = await createQuotation(payload);
        setBanner({
          type: 'success',
          text: `Quotation ${saved.quotationNumber} saved to MongoDB.`,
        });
      }

      await loadQuotations();
      setEditingQuotation(null);
      setSelectedQuotation(saved);
      setMode('view');
      setQuotationIdInUrl(saved._id);
    } finally {
      setSaving(false);
    }
  };

  const handleStartNew = (companyId = '') => {
    setBanner(null);
    setActiveTab('quotations');
    setEditingQuotation(null);
    setSelectedQuotation(null);
    setPreselectedCompanyForQuote(companyId);
    setMode('create');
    setQuotationIdInUrl(null);
  };

  const handleStartEdit = (quotation) => {
    setBanner(null);
    setActiveTab('quotations');
    setEditingQuotation(quotation);
    setSelectedQuotation(quotation);
    setMode('edit');
  };

  const handleCancelEdit = () => {
    setEditingQuotation(null);
    if (selectedQuotation) {
      setMode('view');
    } else {
      setMode('create');
    }
  };

  const handleDeleteQuotation = async (quotation) => {
    const confirmed = window.confirm(
      `Delete quotation ${quotation.quotationNumber} for "${quotation.customerName}"?`
    );
    if (!confirmed) return;

    setDeletingId(quotation._id);
    setBanner(null);
    try {
      await deleteQuotation(quotation._id);
      setBanner({
        type: 'success',
        text: `Quotation ${quotation.quotationNumber} deleted.`,
      });
      await loadQuotations();
      if (selectedQuotation?._id === quotation._id || editingQuotation?._id === quotation._id) {
        setSelectedQuotation(null);
        setEditingQuotation(null);
        setMode('create');
        setQuotationIdInUrl(null);
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.message || 'Failed to delete quotation.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveCompany = async (payload, existingId) => {
    setBanner(null);
    if (existingId) {
      const updated = await updateCompany(existingId, payload);
      setBanner({ type: 'success', text: `Company "${updated.name}" updated.` });
    } else {
      const created = await createCompany(payload);
      setBanner({ type: 'success', text: `Company "${created.name}" added.` });
    }
    await Promise.all([loadCompanies(), loadProducts()]);
  };

  const handleDeleteCompany = async (company) => {
    setBanner(null);
    try {
      await deleteCompany(company._id);
      setBanner({
        type: 'success',
        text: `Company "${company.name}" and its products deleted.`,
      });
      if (selectedCompanyForProducts === company._id) {
        setSelectedCompanyForProducts('');
      }
      if (preselectedCompanyForQuote === company._id) {
        setPreselectedCompanyForQuote('');
      }
      await Promise.all([loadCompanies(), loadProducts()]);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.message || 'Failed to delete company.',
      });
    }
  };

  const handleAddProductsBatch = async (companyId, productsPayload) => {
    setBanner(null);
    const created = await createProductsBatch(companyId, productsPayload);
    setBanner({
      type: 'success',
      text: `${created.length} ${created.length === 1 ? 'product' : 'products'} added successfully.`,
    });
    await Promise.all([loadProducts(), loadCompanies()]);
  };

  const handleUpdateProduct = async (id, payload) => {
    setBanner(null);
    const updated = await updateProduct(id, payload);
    setBanner({ type: 'success', text: `Product "${updated.name}" updated.` });
    await Promise.all([loadProducts(), loadCompanies()]);
  };

  const handleDeleteProduct = async (product) => {
    setBanner(null);
    try {
      await deleteProduct(product._id);
      setBanner({ type: 'success', text: `Product "${product.name}" deleted.` });
      await Promise.all([loadProducts(), loadCompanies()]);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.message || 'Failed to delete product.',
      });
    }
  };

  const handleOpenCompanyProducts = (companyId) => {
    setBanner(null);
    setSelectedCompanyForProducts(companyId);
    setActiveTab('products');
  };

  return (
    <div className="workspace-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setBanner(null);
          setActiveTab(tab);
        }}
        onNewQuotation={() => handleStartNew('')}
        counts={{
          quotations: quotations.length,
          companies: companies.length,
          products: products.length,
        }}
      />

      <div className="workspace-content">
        <header className="top-header no-print">
          <div className="header-inner">
            <div>
              <h1>
                {activeTab === 'quotations'
                  ? 'Quotation Management'
                  : activeTab === 'companies'
                  ? 'Companies Directory'
                  : 'Products & Services Catalog'}
              </h1>
              <p className="header-subtitle">
                {activeTab === 'quotations'
                  ? 'Select a company and its products, calculate INR + GST, and issue quotations'
                  : activeTab === 'companies'
                  ? 'Manage company profiles, billing addresses, and contact numbers'
                  : 'Organize products and INR unit rates under each saved company'}
              </p>
            </div>
            <div className="header-actions">
              {activeTab === 'quotations' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleStartNew('')}
                >
                  <IconPlus size={16} />
                  <span>New Quotation</span>
                </button>
              )}
              {activeTab === 'companies' && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setActiveTab('products')}
                >
                  <IconPackage size={16} />
                  <span>Manage Products</span>
                </button>
              )}
              {activeTab === 'products' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleStartNew(selectedCompanyForProducts)}
                >
                  <IconFileText size={16} />
                  <span>Create Quotation</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="workspace-main">
          <section className="kpi-strip no-print" aria-label="Workspace summary">
            <div className="kpi-card">
              <div className="kpi-icon kpi-blue">
                <IconFileText size={18} />
              </div>
              <div>
                <div className="kpi-label">Saved Quotations</div>
                <div className="kpi-value tabular-num">{quotations.length}</div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon kpi-green">
                <span className="inr-glyph">₹</span>
              </div>
              <div>
                <div className="kpi-label">Total Quoted Value</div>
                <div className="kpi-value tabular-num">{formatINR(totalQuotedValue)}</div>
              </div>
            </div>

            <button
              type="button"
              className="kpi-card kpi-clickable"
              onClick={() => setActiveTab('companies')}
            >
              <div className="kpi-icon kpi-indigo">
                <IconBuilding size={18} />
              </div>
              <div>
                <div className="kpi-label">Companies</div>
                <div className="kpi-value tabular-num">{companies.length}</div>
              </div>
            </button>

            <button
              type="button"
              className="kpi-card kpi-clickable"
              onClick={() => setActiveTab('products')}
            >
              <div className="kpi-icon kpi-amber">
                <IconPackage size={18} />
              </div>
              <div>
                <div className="kpi-label">Catalog Products</div>
                <div className="kpi-value tabular-num">{products.length}</div>
              </div>
            </button>
          </section>

          {banner && (
            <div
              className={`alert no-print ${
                banner.type === 'success' ? 'alert-success' : 'alert-error'
              }`}
              role="status"
            >
              <span>{banner.text}</span>
              <button
                type="button"
                className="alert-close"
                onClick={() => setBanner(null)}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          )}

          {activeTab === 'companies' && (
            <CompaniesManager
              companies={companies}
              loading={companiesLoading}
              onSaveCompany={handleSaveCompany}
              onDeleteCompany={handleDeleteCompany}
              onOpenCompanyProducts={handleOpenCompanyProducts}
              onStartQuotationWithCompany={(companyId) => handleStartNew(companyId)}
            />
          )}

          {activeTab === 'products' && (
            <ProductsManager
              companies={companies}
              products={products}
              loading={productsLoading}
              selectedCompanyId={selectedCompanyForProducts}
              onSelectCompanyId={setSelectedCompanyForProducts}
              onAddProductsBatch={handleAddProductsBatch}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              onGoToCompanies={() => setActiveTab('companies')}
            />
          )}

          {activeTab === 'quotations' && (
            <div className="main-layout">
              <div className="primary-pane">
                {mode === 'view' ? (
                  <QuotationDetail
                    quotation={selectedQuotation}
                    loading={detailLoading}
                    onEdit={handleStartEdit}
                    onDelete={handleDeleteQuotation}
                    onCreateNew={() => handleStartNew('')}
                    deleting={deletingId === selectedQuotation?._id}
                  />
                ) : (
                  <QuotationForm
                    editingQuotation={mode === 'edit' ? editingQuotation : null}
                    companies={companies}
                    products={products}
                    preselectedCompanyId={preselectedCompanyForQuote}
                    onSave={handleSaveQuotation}
                    onCancelEdit={handleCancelEdit}
                    onOpenCompaniesTab={() => setActiveTab('companies')}
                    onOpenProductsTab={handleOpenCompanyProducts}
                    saving={saving}
                  />
                )}
              </div>

              <QuotationList
                quotations={quotations}
                loading={listLoading}
                selectedId={selectedQuotation?._id}
                onSelect={(id) => openQuotationById(id, true)}
                onEdit={handleStartEdit}
                onDelete={handleDeleteQuotation}
                deletingId={deletingId}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
