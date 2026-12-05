const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || 'Request failed.');
    error.status = response.status;
    error.errors = payload.errors || {};
    error.itemErrors = payload.itemErrors || [];
    throw error;
  }

  return payload;
}

export async function fetchQuotations() {
  const data = await request('/quotations');
  return data.quotations || [];
}

export async function fetchQuotationById(id) {
  const data = await request(`/quotations/${id}`);
  return data.quotation;
}

export async function createQuotation(quotationPayload) {
  const data = await request('/quotations', {
    method: 'POST',
    body: JSON.stringify(quotationPayload),
  });
  return data.quotation;
}

export async function updateQuotation(id, quotationPayload) {
  const data = await request(`/quotations/${id}`, {
    method: 'PUT',
    body: JSON.stringify(quotationPayload),
  });
  return data.quotation;
}

export async function deleteQuotation(id) {
  return request(`/quotations/${id}`, {
    method: 'DELETE',
  });
}
