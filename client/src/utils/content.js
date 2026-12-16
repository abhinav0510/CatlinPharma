/** Lists kept in Settings (stats, partners, leadership...) are stored as JSON text. */
export const parseList = (raw) => {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((item) => item && typeof item === 'object') : [];
  } catch {
    return [];
  }
};

export const PRESCRIPTION_TYPES = {
  OTC: 'Over the counter',
  PRESCRIPTION: 'Prescription only (Rx)',
  SCHEDULE_H: 'Rx - Schedule H',
  SCHEDULE_H1: 'Rx - Schedule H1',
  SCHEDULE_X: 'Rx - Schedule X',
};

export const BLOG_CATEGORIES = ['Research & Innovation', 'Company News', 'Science & Health', 'Resources'];
export const GALLERY_CATEGORIES = ['Labs & Research', 'Manufacturing', 'Quality Control', 'Corporate', 'Events'];
