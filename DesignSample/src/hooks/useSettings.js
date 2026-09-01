import { useState, useEffect } from 'react';
import { fetchApi } from '../utils/api';

export const useSettings = () => {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await fetchApi('/api/settings');
        if (res.ok) {
          const data = await res.json();
          setSettings(data && typeof data === 'object' ? data : {});
        }
      } catch (e) {
        console.error("Failed to load settings", e);
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  return { settings, loading };
};
