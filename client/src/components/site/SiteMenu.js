"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSettings } from '../../hooks/useSettings';
import { fetchApi } from '../../utils/api';
import { parseList } from '../../utils/content';

export const useCategories = () => {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    fetchApi('/api/categories')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);
  return categories;
};

/** Slide-in menu listing every public page. */
export default function SiteMenu({ open, onClose }) {
  const { settings, brand } = useSettings();
  const categories = useCategories();

  const links = [
    { href: '/', label: 'Home' },
    { href: '/about', label: 'About us' },
    { href: '/products', label: 'All products' },
    ...categories.map((c) => ({ href: `/${c.slug}`, label: c.name, nested: true })),
    { href: '/dealers', label: 'Dealer network' },
    parseList(settings.leadership).length > 0 && { href: '/founders', label: 'Leadership' },
    { href: '/blogs', label: 'News & blogs' },
    { href: '/gallery', label: 'Gallery' },
    { href: '/careers', label: 'Careers' },
    { href: '/#contact', label: 'Contact us' },
    { href: '/report-side-effect', label: 'Report a side effect' },
  ].filter(Boolean);

  return (
    <>
      <div
        className={`fixed inset-0 z-[60] bg-night/60 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      <div
        className={`fixed on-colour top-0 right-0 z-[61] w-[88%] max-w-xl h-full bg-secondary text-white transition-transform duration-500 ease-[cubic-bezier(0.2,1,0.3,1)] overflow-y-auto px-7 py-5 md:px-12 ${open ? 'translate-x-0' : 'translate-x-full invisible'}`}
        aria-hidden={!open}
      >
        <div className="flex justify-between items-center mb-10">
          <span className="title-sm text-xl truncate">{brand.name}</span>
          <button onClick={onClose} aria-label="Close menu" className="p-2 hover:bg-white/15 rounded-full">
            <span className="material-symbols-outlined block">close</span>
          </button>
        </div>
        <nav className="flex flex-col">
          {links.map((link) => (
            <Link
              key={link.href + link.label}
              href={link.href}
              onClick={onClose}
              className={`transition-transform hover:translate-x-2 ${link.nested ? 'pl-7 py-1.5 text-lg text-white/80 hover:text-white' : 'title-sm py-2 text-3xl md:text-4xl'}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
