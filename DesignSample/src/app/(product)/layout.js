"use client";

import React from 'react';
import { useSettings } from '../../hooks/useSettings';
import HeaderNavbar from '../../components/HeaderNavbar';

export default function ProductLayout({ children }) {
  const { settings } = useSettings();

  return (
    <div className="bg-[#F8FCFD] text-on-surface font-body-md antialiased overflow-x-hidden min-h-screen flex flex-col">
      {/* Header Navigation */}
      <HeaderNavbar />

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
