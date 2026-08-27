"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useSettings } from '../../hooks/useSettings';

export default function ProductLayout({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { settings } = useSettings();

  return (
    <div className="bg-background text-on-surface font-body-md antialiased overflow-x-hidden min-h-screen flex flex-col">
      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-50 bg-surface/70 backdrop-blur-md border-b border-white/20 shadow-sm transition-all duration-300 ease-in-out">
        <div className="flex justify-between items-center px-margin-mobile md:px-margin-desktop py-4 max-w-[1440px] mx-auto">
          <Link href="/" className="text-primary hover:bg-white/10 transition-all rounded-full p-2">
            <span className="material-symbols-outlined">home</span>
          </Link>
          <div className="font-headline-md text-headline-md tracking-tight font-bold text-primary">
            {settings.site_name || 'CATLIN PHARMA'}
          </div>
          <button onClick={() => setDrawerOpen(true)} className="text-primary hover:bg-white/10 transition-all rounded-full p-2">
            <span className="material-symbols-outlined">menu</span>
          </button>
        </div>
      </header>

      {/* NavigationDrawer Overlay */}
      <div 
        className={`fixed inset-0 z-[60] bg-black/20 backdrop-blur-sm transition-opacity duration-500 ${drawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setDrawerOpen(false)}
      ></div>

      {/* NavigationDrawer Panel */}
      <div className={`fixed top-0 left-0 z-[61] w-[85%] md:w-[30%] max-w-[400px] h-full bg-surface/95 backdrop-blur-xl shadow-2xl border-r border-outline-variant/30 transition-transform duration-500 ease-out flex flex-col overflow-y-auto ${drawerOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col p-margin-mobile md:p-margin-desktop space-y-4 h-full relative">
          <div className="flex justify-between items-center mb-lg">
            <h2 className="font-headline-lg text-headline-lg font-bold text-primary">Catlin Pharmaceuticals</h2>
            <button onClick={() => setDrawerOpen(false)} className="p-2 text-on-surface-variant hover:bg-surface-container-low rounded-full">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <nav className="flex flex-col space-y-2">
            <Link href="/" className="text-on-surface-variant p-4 flex items-center gap-4 hover:bg-surface-container-low rounded-lg hover:translate-x-2 transition-transform" onClick={() => setDrawerOpen(false)}>
              <span className="material-symbols-outlined">home</span>
              <span className="font-body-lg text-body-lg">Home</span>
            </Link>
            <Link href="/about" className="text-on-surface-variant p-4 flex items-center gap-4 hover:bg-surface-container-low rounded-lg hover:translate-x-2 transition-transform" onClick={() => setDrawerOpen(false)}>
              <span className="material-symbols-outlined">info</span>
              <span className="font-body-lg text-body-lg">About</span>
            </Link>
            <Link href="/tablets" className="text-on-surface-variant p-4 flex items-center gap-4 hover:bg-surface-container-low rounded-lg hover:translate-x-2 transition-transform" onClick={() => setDrawerOpen(false)}>
              <span className="material-symbols-outlined">medication</span>
              <span className="font-body-lg text-body-lg">Tablets</span>
            </Link>
            <Link href="/capsules" className="text-on-surface-variant p-4 flex items-center gap-4 hover:bg-surface-container-low rounded-lg hover:translate-x-2 transition-transform" onClick={() => setDrawerOpen(false)}>
              <span className="material-symbols-outlined">pill</span>
              <span className="font-body-lg text-body-lg">Capsules</span>
            </Link>
            <Link href="/injectables" className="text-on-surface-variant p-4 flex items-center gap-4 hover:bg-surface-container-low rounded-lg hover:translate-x-2 transition-transform" onClick={() => setDrawerOpen(false)}>
              <span className="material-symbols-outlined">vaccines</span>
              <span className="font-body-lg text-body-lg">Injectables</span>
            </Link>
            <Link href="/syrups" className="text-on-surface-variant p-4 flex items-center gap-4 hover:bg-surface-container-low rounded-lg hover:translate-x-2 transition-transform" onClick={() => setDrawerOpen(false)}>
              <span className="material-symbols-outlined">sanitizer</span>
              <span className="font-body-lg text-body-lg">Syrups</span>
            </Link>
            <Link href="/founders" className="text-on-surface-variant p-4 flex items-center gap-4 hover:bg-surface-container-low rounded-lg hover:translate-x-2 transition-transform" onClick={() => setDrawerOpen(false)}>
              <span className="material-symbols-outlined">groups</span>
              <span className="font-body-lg text-body-lg">Founders</span>
            </Link>
            <Link href="/careers" className="text-on-surface-variant p-4 flex items-center gap-4 hover:bg-surface-container-low rounded-lg hover:translate-x-2 transition-transform" onClick={() => setDrawerOpen(false)}>
              <span className="material-symbols-outlined">work</span>
              <span className="font-body-lg text-body-lg">Careers</span>
            </Link>
            <Link href="/blogs" className="text-on-surface-variant p-4 flex items-center gap-4 hover:bg-surface-container-low rounded-lg hover:translate-x-2 transition-transform" onClick={() => setDrawerOpen(false)}>
              <span className="material-symbols-outlined">article</span>
              <span className="font-body-lg text-body-lg">Blogs</span>
            </Link>
            <Link href="/gallery" className="text-on-surface-variant p-4 flex items-center gap-4 hover:bg-surface-container-low rounded-lg hover:translate-x-2 transition-transform" onClick={() => setDrawerOpen(false)}>
              <span className="material-symbols-outlined">photo_library</span>
              <span className="font-body-lg text-body-lg">Gallery</span>
            </Link>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      {children}

      {/* Footer */}
      <footer className="w-full mt-auto border-t border-on-primary/10 bg-primary text-on-primary font-body-md text-body-md shadow-flat">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter px-margin-desktop py-xl max-w-[1440px] mx-auto">
          <div className="col-span-1 lg:col-span-2">
            <div className="font-headline-md text-headline-md text-on-primary mb-4 font-bold tracking-tight">{settings.site_name || 'CATLIN PHARMA'}</div>
            <p className="text-on-primary/70 max-w-[384px] mb-4">© {new Date().getFullYear()} {settings.site_name || 'Catlin Pharmaceuticals'}. {settings.footer_text || 'Advancing global health through molecular precision.'}</p>
            {settings.contact_email && (
              <p className="text-on-primary/70 flex items-center gap-2 mb-1">
                <span className="material-symbols-outlined text-sm">mail</span> {settings.contact_email}
              </p>
            )}
            {settings.contact_phone && (
              <p className="text-on-primary/70 flex items-center gap-2">
                <span className="material-symbols-outlined text-sm">call</span> {settings.contact_phone}
              </p>
            )}
          </div>
          <div className="flex flex-col space-y-3">
            <a className="text-on-primary/70 hover:text-on-primary transition-all duration-200 underline underline-offset-4" href="#">Privacy Policy</a>
            <a className="text-on-primary/70 hover:text-on-primary transition-all duration-200 underline underline-offset-4" href="#">Terms of Service</a>
          </div>
          <div className="flex flex-col space-y-3">
            <a className="text-on-primary/70 hover:text-on-primary transition-all duration-200 underline underline-offset-4" href="#">Whistleblower Policy</a>
            <a className="text-on-primary/70 hover:text-on-primary transition-all duration-200 underline underline-offset-4" href="#">Global Presence</a>
            <a className="text-on-primary/70 hover:text-on-primary transition-all duration-200 underline underline-offset-4" href="#">Investors</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
