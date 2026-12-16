// In Docker the API container is called "backend"; on a developer machine it runs on this computer.
export const backendUrl = process.env.BACKEND_URL
  || (process.env.NODE_ENV === 'production' ? 'http://backend:8080' : 'http://127.0.0.1:8080');
