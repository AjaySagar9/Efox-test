import { apiRequest } from './client.js';

export async function fetchQuotations() {
  const data = await apiRequest('/quotations');
  return data.quotations || [];
}

export async function fetchQuotationById(id) {
  const data = await apiRequest(`/quotations/${id}`);
  return data.quotation;
}

export async function createQuotation(quotationPayload) {
  const data = await apiRequest('/quotations', {
    method: 'POST',
    body: JSON.stringify(quotationPayload),
  });
  return data.quotation;
}

export async function updateQuotation(id, quotationPayload) {
  const data = await apiRequest(`/quotations/${id}`, {
    method: 'PUT',
    body: JSON.stringify(quotationPayload),
  });
  return data.quotation;
}

export async function deleteQuotation(id) {
  return apiRequest(`/quotations/${id}`, {
    method: 'DELETE',
  });
}
