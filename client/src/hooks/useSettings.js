import { useState, useEffect } from 'react';
import { fetchApi } from '../utils/api';

// Header, page and footer all need the settings; share one request between them.
const MAX_AGE = 10_000;
let cached = null;

const loadSettings = () => {
  if (!cached || Date.now() - cached.at > MAX_AGE) {
    const request = fetchApi('/api/settings')
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => (data && typeof data === 'object' ? data : {}))
      .catch(() => {
        cached = null;
        return {};
      });
    cached = { at: Date.now(), request };
  }
  return cached.request;
};

export const useSettings = () => {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadSettings().then((data) => {
      if (!active) return;
      setSettings(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const siteName = settings.site_name || 'Our Company';
  const [shortName, ...rest] = siteName.split(' ');
  return {
    settings,
    loading,
    brand: {
      name: siteName,
      short: shortName,
      tagline: rest.join(' '),
      logo: settings.logo_url || '',
    },
    // Texts about own production and research are only shown for a manufacturer
    isManufacturer: settings.business_type === 'MANUFACTURER',
  };
};
