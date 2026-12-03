export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export const EVENT_CATEGORIES = [
  { value: 'CONCERTS', label: 'Concerts' },
  { value: 'WORKSHOPS', label: 'Workshops' },
  { value: 'TECHNOLOGY', label: 'Technology' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'EDUCATION', label: 'Education' },
  { value: 'CULTURAL_EVENTS', label: 'Cultural Events' },
  { value: 'OTHER_EVENTS', label: 'Other Events' },
];

export const DEFAULT_EVENT_IMAGE =
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80';
