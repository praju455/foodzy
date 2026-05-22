import { api } from './axiosInstance';
import { Restaurant } from '../types';

export const getFavourites = () =>
  api.get('/favourites').then(r => r.data.data as Restaurant[]);

export const addFavourite = (restaurantId: number) =>
  api.post(`/favourites/${restaurantId}`);

export const removeFavourite = (restaurantId: number) =>
  api.delete(`/favourites/${restaurantId}`);
