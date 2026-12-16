import { fetchApi } from './api';

/**
 * Work done in the field is first stored on the phone and then sent. Without a connection it waits here.
 * The server stores every item once, however often it arrives. All keys contain the person's e-mail, so
 * colleagues who share a phone never see or send each other's work.
 */
const person = () => {
  try {
    const part = localStorage.getItem('token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(part)).sub;
  } catch {
    return 'unknown';
  }
};
const key = (name) => `field-${name}:${person()}`;
export const load = (name, fallback = null) => {
  try {
    return JSON.parse(localStorage.getItem(key(name))) ?? fallback;
  } catch {
    return fallback;
  }
};
export const store = (name, value) => (value === null ? localStorage.removeItem(key(name)) : localStorage.setItem(key(name), JSON.stringify(value)));

/** Called on logout: names and phone numbers leave the phone, unsent work stays. */
export const forgetFieldData = () => localStorage.removeItem(key('data'));

export const queue = () => load('queue', []);
export const enqueue = (item) => store('queue', [...queue(), { id: crypto.randomUUID(), ...item }]);
export const dropItem = (id) => store('queue', queue().filter((i) => i.id !== id));
export const replaceItem = (id, change) => store('queue', queue().map((i) => (i.id === id ? { ...i, error: undefined, ...change } : i)));

let sending = false;
/** Sends in the order in which things happened. Resolves to the number of items that were sent. */
export const flush = async () => {
  if (sending) return 0;
  sending = true;
  let sent = 0;
  try {
    for (const item of queue()) {
      if (item.error) continue;
      let response;
      try {
        response = await fetchApi(item.path, { method: 'POST', body: JSON.stringify(item.body) });
      } catch {
        break; // no connection: everything stays for the next try
      }
      if (response.ok) {
        dropItem(item.id);
        sent++;
      } else if (response.status >= 500 || response.status === 401) {
        break;
      } else {
        // The server refuses this one for good; the person has to decide
        const data = await response.json().catch(() => ({}));
        store('queue', queue().map((i) => (i.id === item.id ? { ...i, error: data.error || 'Refused by the server' } : i)));
      }
    }
  } finally {
    sending = false;
  }
  return sent;
};

/** Asked for only at the start and end of the day and of a visit; there is no tracking in between. */
export const moment = () => new Promise((resolve) => {
  const at = Date.now();
  if (!navigator.geolocation) { resolve({ at }); return; }
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => resolve({ at, lat: coords.latitude, lng: coords.longitude, accuracy: Math.round(coords.accuracy) }),
    () => resolve({ at }),
    { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
  );
});
