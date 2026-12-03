import api from './api';

export const recommendationService = {
  getRecommendations: (payload) =>
    api.post('/recommendations', payload).then((r) => r.data),
};
