"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import NavigationDrawer from './NavigationDrawer';

export default function HeaderNavbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'About', href: '/about' },
    { label: 'Products', href: '/#products' },
    { label: 'Dealers', href: '/dealers' },
    { label: 'Blogs', href: '/blogs' },
    { label: 'Media', href: '/gallery' },
  ];

  const isLinkActive = (link) => {
    if (link.href === '/') return pathname === '/';
    if (link.href === '/about') return pathname === '/about';
    if (link.href === '/dealers') return pathname === '/dealers';
    if (link.href === '/blogs') return pathname?.startsWith('/blogs');
    if (link.href === '/gallery') return pathname?.startsWith('/gallery');
    if (link.href === '/#products') {
      return (
        pathname === '/products' ||
        ['/tablets', '/capsules', '/injectables', '/syrups'].some((p) =>
          pathname?.startsWith(p)
        )
      );
    }
    return false;
  };

  return (
    <>
      {/* Drawer */}
      <NavigationDrawer isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

      {/* Floating Sticky Header Navigation */}
      <header className="sticky top-4 md:top-6 z-50 flex justify-center px-4 md:px-12 mb-6">
        <div
          className={`w-full max-w-[1440px] flex justify-between items-center transition-all duration-300 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(16,36,63,0.08)] border border-white/80 rounded-full py-2.5 px-5 md:px-8 ${
            isScrolled ? 'shadow-lg bg-white/95' : ''
          }`}
        >
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 select-none group shrink-0">
            <div className="relative flex items-center justify-center transition-all duration-300">
              <img
                src="/assets/catlin_logo.png"
                alt="Catlin Logo"
                className="h-9 md:h-10 w-auto object-contain group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="flex flex-col leading-none">
              <span
                className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#10243F] transition-colors duration-300"
                style={{ fontFamily: 'var(--font-manrope, Inter), sans-serif' }}
              >
                Catlin
              </span>
              <span className="text-[9px] md:text-[10px] tracking-[0.22em] font-bold uppercase text-[#20B8B0] transition-colors duration-300 mt-0.5">
                PHARMACEUTICALS
              </span>
            </div>
          </Link>

          {/* Nav Capsule Links */}
          <nav className="hidden md:flex items-center gap-1.5 bg-white/90 backdrop-blur-md shadow-xs border border-slate-100/80 px-3 py-1.5 rounded-full">
            {navLinks.map((link) => {
              const active = isLinkActive(link);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={`text-sm px-4 md:px-5 py-2 rounded-full transition-all duration-200 ${
                    active
                      ? 'font-bold bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] text-white shadow-sm shadow-teal-500/20'
                      : 'font-semibold text-[#10243F] hover:text-[#20B8B0] hover:bg-[#EEF8FA]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 md:gap-3 shrink-0">
            {/* Mail Contact Button */}
            <Link
              href="/#contact"
              aria-label="Contact Us"
              className="w-10 h-10 md:w-11 md:h-11 rounded-full bg-white shadow-[0_8px_25px_rgba(16,36,63,0.08)] border border-white/80 text-[#20B8B0] hover:text-[#238EDB] hover:scale-105 transition-all flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl md:text-2xl font-bold">
                mail
              </span>
            </Link>

            {/* Menu Drawer Toggle Button */}
            <button
              aria-label="Open Navigation Menu"
              onClick={() => setIsMenuOpen(true)}
              className="w-10 h-10 md:w-11 md:h-11 rounded-full bg-white shadow-[0_8px_25px_rgba(16,36,63,0.08)] border border-white/80 text-[#10243F] hover:text-[#20B8B0] hover:scale-105 transition-all flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl font-bold">menu</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
