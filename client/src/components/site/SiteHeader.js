"use client";

import BrandLogo from './BrandLogo';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSettings } from '../../hooks/useSettings';
import SiteMenu from './SiteMenu';

const LINKS = [
  ['/products', 'Products'],
  ['/about', 'About'],
  ['/dealers', 'Dealers'],
  ['/blogs', 'News'],
  ['/careers', 'Careers'],
];

/** Header of every public page */
export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const { brand } = useSettings();

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 bg-white">
        <div className="max-w-[90rem] mx-auto flex items-center gap-5 px-5 md:px-10 h-18">
          <Link href="/" className="flex items-center gap-3 min-w-0 mr-auto">
            <BrandLogo brand={brand} className="h-9" />
            <span className="title-sm text-2xl text-ink truncate">{brand.name}</span>
          </Link>
          <nav className="hidden lg:flex items-center self-stretch">
            {LINKS.map(([href, label]) => (
              <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}
                className="px-4 py-2 rounded-full font-medium text-ink hover:bg-foil aria-[current]:bg-foil transition-colors">
                {label}
              </Link>
            ))}
          </nav>
          <Link href="/#contact" className="btn max-sm:hidden min-h-0! py-2.5! px-5!">Contact</Link>
          <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className="p-2 -mr-2 rounded-full text-ink hover:bg-foil">
            <span className="material-symbols-outlined block">menu</span>
          </button>
        </div>
      </header>
      <SiteMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
