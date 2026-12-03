import api from './api';

export const dashboardService = {
  getUserDashboard: () => api.get('/dashboard/user').then((r) => r.data),
  getOrganizerDashboard: () =>
    api.get('/organizer/dashboard').then((r) => r.data),
};
