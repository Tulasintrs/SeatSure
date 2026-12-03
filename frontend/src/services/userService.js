import api from './api';

export const userService = {
  getProfile: () => api.get('/users/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/users/me', payload).then((r) => r.data),
  changePassword: (payload) =>
    api.put('/users/me/password', payload).then((r) => r.data),
};
