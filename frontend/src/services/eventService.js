import api from './api';

export const eventService = {
  searchEvents: (params) => api.get('/events', { params }).then((r) => r.data),
  getEvent: (id) => api.get(`/events/${id}`).then((r) => r.data),
  getAvailability: (id) =>
    api.get(`/events/${id}/availability`).then((r) => r.data),
  createEvent: (payload) => api.post('/events', payload).then((r) => r.data),
  updateEvent: (id, payload) =>
    api.put(`/events/${id}`, payload).then((r) => r.data),
  closeEvent: (id) => api.post(`/events/${id}/close`).then((r) => r.data),
  cancelEvent: (id) => api.post(`/events/${id}/cancel`).then((r) => r.data),
  deleteEvent: (id) => api.delete(`/events/${id}`).then((r) => r.data),
};
