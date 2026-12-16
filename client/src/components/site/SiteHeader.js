"use client";

import BrandLogo from './BrandLogo';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSettings } from '../../hooks/useSettings';
import SiteMenu from './SiteMenu';

const LINKS = [
  ['/', 'Home'],
  ['/about', 'About'],
  ['/products', 'Products'],
  ['/dealers', 'Dealers'],
  ['/blogs', 'News'],
  ['/careers', 'Careers'],
  ['/#contact', 'Contact'],
];

/** Header of every inner page. The home page has its own animated header but shares the menu. */
export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const { brand } = useSettings();

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b border-[#E2E8F0] shadow-xs">
        <div className="max-w-[1440px] mx-auto flex justify-between items-center gap-4 px-5 md:px-10 h-16">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <BrandLogo brand={brand} className="h-9" />
            <span className="font-extrabold text-lg text-[#10243F] truncate">{brand.name}</span>
          </Link>
          <nav className="hidden lg:flex items-center gap-1">
            {LINKS.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className={`text-sm px-4 py-2 rounded-full transition-colors ${pathname === href ? 'bg-secondary text-white font-bold' : 'text-[#10243F] font-semibold hover:bg-accent-50 hover:text-secondary'}`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className="p-2 rounded-full text-[#10243F] hover:bg-accent-50">
            <span className="material-symbols-outlined block">menu</span>
          </button>
        </div>
      </header>
      <SiteMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
