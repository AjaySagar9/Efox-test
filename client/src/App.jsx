import { useCallback, useEffect, useState } from 'react';
import {
  createQuotation,
  deleteQuotation,
  fetchQuotationById,
  fetchQuotations,
  updateQuotation,
} from './api/quotations.js';
import QuotationDetail from './components/QuotationDetail.jsx';
import QuotationForm from './components/QuotationForm.jsx';
import QuotationList from './components/QuotationList.jsx';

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
  const [quotations, setQuotations] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [selectedQuotation, setSelectedQuotation] = useState(null);
  const [editingQuotation, setEditingQuotation] = useState(null);
  const [mode, setMode] = useState('create'); // 'create' | 'edit' | 'view'
  const [banner, setBanner] = useState(null);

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

  const openQuotationById = useCallback(async (id, updateUrl = true) => {
    if (!id) return;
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
    const initialId = getQuotationIdFromUrl();
    if (initialId) {
      openQuotationById(initialId, false);
    }
  }, [loadQuotations, openQuotationById]);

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

  const handleStartNew = () => {
    setBanner(null);
    setEditingQuotation(null);
    setSelectedQuotation(null);
    setMode('create');
    setQuotationIdInUrl(null);
  };

  const handleStartEdit = (quotation) => {
    setBanner(null);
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

  return (
    <div className="app-shell">
      <header className="top-header no-print">
        <div className="container header-inner">
          <div>
            <h1>Mini Quotation Management</h1>
            <p className="header-subtitle">
              Create, calculate (INR + GST), save, and manage customer quotations
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={handleStartNew}>
            + New Quotation
          </button>
        </div>
      </header>

      <main className="container main-layout">
        <div className="primary-pane">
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

          {mode === 'view' ? (
            <QuotationDetail
              quotation={selectedQuotation}
              loading={detailLoading}
              onEdit={handleStartEdit}
              onDelete={handleDeleteQuotation}
              onCreateNew={handleStartNew}
              deleting={deletingId === selectedQuotation?._id}
            />
          ) : (
            <QuotationForm
              editingQuotation={mode === 'edit' ? editingQuotation : null}
              onSave={handleSaveQuotation}
              onCancelEdit={handleCancelEdit}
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
      </main>
    </div>
  );
}
