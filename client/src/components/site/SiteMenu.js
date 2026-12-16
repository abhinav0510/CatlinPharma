"use client";

import BrandLogo from './BrandLogo';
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
    { href: '/', icon: 'home', label: 'Home' },
    { href: '/about', icon: 'info', label: 'About us' },
    { href: '/products', icon: 'medication', label: 'All products' },
    ...categories.map((c) => ({ href: `/${c.slug}`, label: c.name, nested: true })),
    { href: '/dealers', icon: 'storefront', label: 'Dealer network' },
    parseList(settings.leadership).length > 0 && { href: '/founders', icon: 'groups', label: 'Leadership' },
    { href: '/blogs', icon: 'article', label: 'News & blogs' },
    { href: '/gallery', icon: 'photo_library', label: 'Gallery' },
    { href: '/careers', icon: 'work', label: 'Careers' },
    { href: '/#contact', icon: 'mail', label: 'Contact us' },
    { href: '/report-side-effect', icon: 'emergency_home', label: 'Report a side effect' },
  ].filter(Boolean);

  return (
    <>
      <div
        className={`fixed inset-0 z-[60] bg-black/35 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      <div
        className={`fixed top-0 left-0 z-[61] w-[85%] max-w-[360px] h-full bg-white shadow-2xl transition-transform duration-300 ease-out overflow-y-auto p-6 ${open ? 'translate-x-0' : '-translate-x-full invisible'}`}
        aria-hidden={!open}
      >
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo brand={brand} className="h-9" />
            <span className="text-lg font-bold text-secondary truncate">{brand.name}</span>
          </div>
          <button onClick={onClose} aria-label="Close menu" className="p-2 text-[#64748B] hover:bg-gray-100 rounded-full">
            <span className="material-symbols-outlined block">close</span>
          </button>
        </div>
        <nav className="flex flex-col gap-1">
          {links.map((link) => (
            <Link
              key={link.href + link.label}
              href={link.href}
              onClick={onClose}
              className={`flex items-center gap-4 rounded-xl text-[#1E293B] font-medium hover:bg-accent-50 hover:text-secondary transition-colors ${link.nested ? 'pl-14 pr-4 py-2 text-sm' : 'px-4 py-3'}`}
            >
              {link.icon && <span className="material-symbols-outlined text-accent">{link.icon}</span>}
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
