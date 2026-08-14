export const fetchApi = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');
  
  const headers = {
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  // Don't set Content-Type if it's FormData (for file uploads, fetch sets it automatically with boundary)
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${endpoint}`, {
    ...options,
    headers,
  });

  // Handle unauthorized (token expired)
  if (response.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/admin/login';
  }

  return response;
};
