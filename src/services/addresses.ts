/* The customer's address book: /api/v1/addresses/ (list, add, edit, delete). */

import { api, apiAll } from './api';

export interface ApiAddress {
  id: number;
  title?: string | null;
  recipient: string;
  mobile: string;
  city: string;
  line: string;
  postal_code?: string | null;
  is_default: boolean;
}

export type AddressInput = Partial<Omit<ApiAddress, 'id'>>;

export const fetchAddresses = (token: string) => apiAll<ApiAddress>('/addresses/', { auth: token });

export const createAddress = (token: string, body: AddressInput) =>
  api<ApiAddress>('/addresses/', { method: 'POST', auth: token, body });

export const updateAddress = (token: string, id: number, body: AddressInput) =>
  api<ApiAddress>(`/addresses/${id}/`, { method: 'PATCH', auth: token, body });

export const deleteAddress = (token: string, id: number) =>
  api<void>(`/addresses/${id}/`, { method: 'DELETE', auth: token });
