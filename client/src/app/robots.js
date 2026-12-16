import { connection } from 'next/server';
import { siteUrl } from '../utils/server';

export default async function robots() {
  await connection();
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api'] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
