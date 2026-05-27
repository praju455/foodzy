import { api } from './axiosInstance';

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export const sendSupportChat = (message: string, history: ChatMessage[]) =>
  api.post('/support/chat', { message, history }).then(res => res.data.data);

export const getWallet = () =>
  api.get('/support/wallet').then(res => res.data.data);

export const requestRefund = (data: {
  order_id: number;
  reason: string;
  items_affected?: string;
  amount?: number;
}) => api.post('/support/refunds', data).then(res => res.data.data);
