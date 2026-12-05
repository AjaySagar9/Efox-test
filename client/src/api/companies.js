import { apiRequest } from './client.js';

export async function fetchCompanies() {
  const data = await apiRequest('/companies');
  return data.companies || [];
}

export async function createCompany(companyPayload) {
  const data = await apiRequest('/companies', {
    method: 'POST',
    body: JSON.stringify(companyPayload),
  });
  return data.company;
}

export async function updateCompany(id, companyPayload) {
  const data = await apiRequest(`/companies/${id}`, {
    method: 'PUT',
    body: JSON.stringify(companyPayload),
  });
  return data.company;
}

export async function deleteCompany(id) {
  return apiRequest(`/companies/${id}`, {
    method: 'DELETE',
  });
}
