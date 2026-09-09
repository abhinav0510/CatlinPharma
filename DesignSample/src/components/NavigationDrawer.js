"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { fetchApi } from '../utils/api';
import { useSettings } from '../hooks/useSettings';

const DEFAULT_CATEGORIES = [
  { name: 'Tablets', slug: 'tablets', icon: 'medication' },
  { name: 'Capsules', slug: 'capsules', icon: 'pill' },
  { name: 'Injectables', slug: 'injectables', icon: 'vaccines' },
  { name: 'Syrups', slug: 'syrups', icon: 'sanitizer' },
];

const getCategoryIcon = (cat) => {
  if (cat.icon && cat.icon.trim()) return cat.icon;
  const name = (cat.name || '').toLowerCase();
  const slug = (cat.slug || '').toLowerCase();
  if (name.includes('tablet') || slug.includes('tablet')) return 'medication';
  if (name.includes('capsule') || slug.includes('capsule')) return 'pill';
  if (name.includes('injectable') || slug.includes('injectable') || name.includes('injection')) return 'vaccines';
  if (name.includes('syrup') || slug.includes('syrup') || name.includes('liquid')) return 'sanitizer';
  if (name.includes('ointment') || slug.includes('cream')) return 'healing';
  if (name.includes('drop') || slug.includes('eye') || slug.includes('ear')) return 'water_drop';
  return 'medical_services';
};

export default function NavigationDrawer({ isOpen, onClose }) {
  const pathname = usePathname();
  const { settings } = useSettings();
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);

  useEffect(() => {
    let isMounted = true;

    const loadCategories = async () => {
      try {
        const response = await fetchApi('/api/categories');
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0 && isMounted) {
            setCategories(data);
          }
        }
      } catch (err) {
        console.error('Failed to load categories for navigation drawer:', err);
      }
    };

    if (isOpen) {
      loadCategories();
    }
  }, [isOpen]);

  const navItems = [
    { label: 'Home', href: '/', icon: 'home' },
    { label: 'About', href: '/about', icon: 'info' },
    ...categories.map((cat) => ({
      label: cat.name,
      href: `/${cat.slug || cat.name.toLowerCase()}`,
      icon: getCategoryIcon(cat),
      isCategory: true,
      slug: cat.slug,
    })),
    { label: 'Dealers', href: '/dealers', icon: 'storefront' },
    { label: 'Founders', href: '/founders', icon: 'groups' },
    { label: 'Blogs', href: '/blogs', icon: 'article' },
    { label: 'Media', href: '/gallery', icon: 'photo_library' },
  ];

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-[60] bg-black/35 backdrop-blur-xs transition-opacity duration-500 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div
        className={`fixed top-0 left-0 z-[61] w-[88%] sm:w-[350px] md:w-[360px] h-full bg-white shadow-2xl rounded-r-[32px] transition-transform duration-500 ease-out flex flex-col justify-between overflow-hidden border-r border-slate-100 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Header & Close button */}
        <div className="p-5 pb-3 flex flex-col relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors shadow-2xs z-10"
            aria-label="Close Navigation Menu"
          >
            <span className="material-symbols-outlined text-lg font-bold">close</span>
          </button>

          {/* Catlin Logo Header */}
          <div className="flex flex-col items-center pt-2 pb-1 select-none">
            <img
              src={settings?.site_logo || '/assets/catlin_logo.png'}
              alt="Catlin Logo"
              className="h-16 w-auto object-contain max-w-[200px] drop-shadow-xs mb-1"
            />
            <h2 className="text-xl font-black tracking-tight text-[#1E40AF] uppercase leading-none">
              CATLIN
            </h2>
            <p className="text-[9px] font-bold text-[#1E293B] tracking-[0.22em] uppercase mt-1">
              PHARMACEUTICALS
            </p>
            <div className="flex items-center justify-center gap-2 mt-1.5">
              <div className="w-5 h-[1px] bg-blue-300/80"></div>
              <span className="text-[10px] font-medium italic text-[#3B82F6]">Quality Care, Always</span>
              <div className="w-5 h-[1px] bg-blue-300/80"></div>
            </div>
          </div>
        </div>

        {/* Scrollable Navigation Links */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2 scrollbar-none">
          {navItems.map((item, idx) => {
            const isActive =
              pathname === item.href ||
              (item.isCategory && pathname === `/${item.slug}`);

            return (
              <Link
                key={idx}
                href={item.href}
                onClick={onClose}
                className={`relative flex items-center justify-between p-3 rounded-2xl transition-all duration-200 group ${
                  isActive
                    ? 'bg-[#F0F6FF] text-[#2563EB] font-bold shadow-2xs border border-blue-100'
                    : 'bg-white hover:bg-[#F8FAFC] text-[#1E293B] font-semibold border border-slate-100/90 hover:border-blue-100'
                }`}
              >
                {/* Active Left Indicator Bar */}
                {isActive && (
                  <div className="absolute left-0 top-2.5 bottom-2.5 w-1 bg-[#2563EB] rounded-r-full" />
                )}

                <div className="flex items-center gap-3.5 pl-1.5">
                  {/* Left Icon Badge */}
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#DBEAFE] text-[#2563EB]'
                        : 'bg-[#F1F5F9] text-[#475569] group-hover:bg-[#EFF6FF] group-hover:text-[#2563EB]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-xl">{item.icon}</span>
                  </div>

                  {/* Label */}
                  <span className="text-sm tracking-tight">{item.label}</span>
                </div>

                {/* Right Chevron Arrow */}
                <span
                  className={`material-symbols-outlined text-base transition-transform group-hover:translate-x-0.5 ${
                    isActive ? 'text-[#2563EB]' : 'text-[#94A3B8] group-hover:text-[#2563EB]'
                  }`}
                >
                  chevron_right
                </span>
              </Link>
            );
          })}
        </div>

        {/* Bottom Banner */}
        <div className="p-4 bg-gradient-to-br from-[#EBF3FC] via-[#F2F7FE] to-[#E3F0FC] rounded-t-3xl border-t border-blue-100/80 relative overflow-hidden shrink-0 mt-2">
          {/* Subtle Watermark Shape */}
          <div className="absolute right-[-10px] bottom-[-10px] pointer-events-none opacity-20">
            <svg width="110" height="110" viewBox="0 0 100 100" fill="none">
              <path d="M50 0L93.3013 25V75L50 100L6.69873 75V25L50 0Z" stroke="#2563EB" strokeWidth="2" fill="none" />
              <path d="M50 20L78.8675 36.6667V70L50 86.6667L21.1325 70V36.6667L50 20Z" stroke="#2563EB" strokeWidth="1.5" fill="none" />
            </svg>
          </div>

          <div className="flex items-center gap-3 relative z-10">
            <div className="w-9 h-9 rounded-full bg-[#2563EB] text-white flex items-center justify-center shrink-0 shadow-md">
              <span className="material-symbols-outlined text-lg">health_and_safety</span>
            </div>
            <p className="text-xs font-semibold text-[#1E3A8A] leading-snug">
              Delivering trusted healthcare solutions for a better tomorrow.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
