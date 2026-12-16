import { connection } from 'next/server';
import { backendUrl } from '../../backend-url.mjs';

/** Reads the API while rendering on the server. Never throws: a page must still load if the API is down. */
export async function fetchFromServer(path, fallback) {
  await connection(); // settings can change at any time, so never freeze them into the build
  try {
    const res = await fetch(`${backendUrl}${path}`, { cache: 'no-store', signal: AbortSignal.timeout(3000) });
    return res.ok ? await res.json() : fallback;
  } catch {
    return fallback;
  }
}

export const siteUrl = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
