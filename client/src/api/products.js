import { apiRequest } from './client.js';

export async function fetchProducts(companyId = '') {
  const query = companyId ? `?companyId=${encodeURIComponent(companyId)}` : '';
  const data = await apiRequest(`/products${query}`);
  return data.products || [];
}

export async function createProductsBatch(companyId, products) {
  const data = await apiRequest('/products', {
    method: 'POST',
    body: JSON.stringify({ companyId, products }),
  });
  return data.products || [];
}

export async function updateProduct(id, productPayload) {
  const data = await apiRequest(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(productPayload),
  });
  return data.product;
}

export async function deleteProduct(id) {
  return apiRequest(`/products/${id}`, {
    method: 'DELETE',
  });
}
