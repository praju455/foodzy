import { api } from './axiosInstance';

export interface SavedAddress {
  address_id: number;
  label: 'Home' | 'Work' | 'Other' | string;
  address_line: string;
  lat: string | null;
  lng: string | null;
  is_default: boolean;
  created_at?: string;
}

export const getAddresses = () =>
  api.get('/addresses').then(r => r.data.data as SavedAddress[]);

export const saveAddress = (data: Partial<SavedAddress>) =>
  api.post('/addresses', data).then(r => r.data.data as SavedAddress);

export const deleteAddress = (id: number) =>
  api.delete(`/addresses/${id}`);

export const setDefaultAddress = (id: number) =>
  api.patch(`/addresses/${id}/set-default`);
