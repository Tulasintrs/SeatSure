import api from './api';

export const bookingService = {
  confirmHold: (holdId, idempotencyKey) =>
    api
      .post(
        `/holds/${holdId}/confirm`,
        {},
        { headers: { 'Idempotency-Key': idempotencyKey } }
      )
      .then((r) => r.data),
  getMyBookings: () => api.get('/bookings/my').then((r) => r.data),
  getBooking: (bookingId) =>
    api.get(`/bookings/${bookingId}`).then((r) => r.data),
  cancelBooking: (bookingId, reason) =>
    api
      .delete(`/bookings/${bookingId}`, { data: { reason } })
      .then((r) => r.data),
};
