export const fetchApi = async (endpoint, options = {}) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const headers = { ...options.headers };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(endpoint, { ...options, headers });

  // An expired session sends staff back to the login page. The login page itself is excluded:
  // a wrong password also answers 401, and reloading there wiped the error message.
  if (response.status === 401 && typeof window !== 'undefined') {
    const path = window.location.pathname;
    if (path.startsWith('/admin') && !path.startsWith('/admin/login')) {
      localStorage.removeItem('token');
      window.location.assign('/admin/login');
    }
  }

  return response;
};

/** Sends a public form. Resolves to { ok, error } so every form reports failures the same way. */
export const submitInquiry = async (payload) => {
  try {
    const response = await fetchApi('/api/inquiries', { method: 'POST', body: JSON.stringify(payload) });
    if (response.ok) return { ok: true };
    const data = await response.json().catch(() => ({}));
    return { ok: false, error: data.error || 'Could not send the form. Please try again.' };
  } catch {
    return { ok: false, error: 'Network error. Please try again later.' };
  }
};

/** JSON call for admin screens: returns the data, or throws an Error with the server's message. */
export const apiJson = async (endpoint, { method = 'GET', body } = {}) => {
  let response;
  try {
    response = await fetchApi(endpoint, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // not JSON: handled by the status check below
  }
  if (!response.ok) throw new Error(data?.error || `The server answered with an error (${response.status}).`);
  return data;
};
