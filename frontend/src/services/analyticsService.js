import api from './api';

export const analyticsService = {
  trackEvent: (eventType, metadata = {}) =>
    api.post('/analytics/track', { eventType, metadata }).catch(() => null),
  getSummary: () => api.get('/analytics/summary').then((r) => r.data),
  getMyAnalytics: () => api.get('/analytics/me').then((r) => r.data),
};
