import api from './api';

export const holdService = {
  createHold: (eventId, seatsCount) =>
    api.post(`/events/${eventId}/holds`, { seatsCount }).then((r) => r.data),
  getMyHolds: () => api.get('/holds/my').then((r) => r.data),
  getHold: (holdId) => api.get(`/holds/${holdId}`).then((r) => r.data),
  cancelHold: (holdId) => api.delete(`/holds/${holdId}`).then((r) => r.data),
};
