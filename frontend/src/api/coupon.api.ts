import { api } from './axiosInstance';

export const getCoupons = () => api.get('/coupons').then(res => res.data.data);

export const applyCoupon = (code: string, subtotal: number, deliveryFee: number) =>
  api.post('/coupons/apply', { code, subtotal, delivery_fee: deliveryFee }).then(res => res.data.data);

export const getBestCoupon = (subtotal: number, deliveryFee: number) =>
  api.post('/coupons/best', { subtotal, delivery_fee: deliveryFee }).then(res => res.data.data);
