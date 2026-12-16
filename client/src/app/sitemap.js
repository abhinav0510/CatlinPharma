import { fetchFromServer, siteUrl } from '../utils/server';

const PAGES = ['', '/about', '/products', '/dealers', '/blogs', '/gallery', '/careers', '/report-side-effect', '/privacy-policy', '/terms'];

export default async function sitemap() {
  const [categories, blogs] = await Promise.all([
    fetchFromServer('/api/categories', []),
    fetchFromServer('/api/blogs', []),
  ]);
  return [
    ...PAGES.map((path) => ({ url: siteUrl + path })),
    ...categories.map((c) => ({ url: `${siteUrl}/${c.slug}` })),
    ...blogs.map((b) => ({ url: `${siteUrl}/blogs/${b.slug}`, lastModified: b.updatedAt || b.createdAt })),
  ];
}
