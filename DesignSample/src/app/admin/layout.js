"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export default function AdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.resolve().then(() => {
      if (pathname?.startsWith('/admin/login')) {
        setIsAuthenticated(true);
        setLoading(false);
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/admin/login');
      } else {
        setIsAuthenticated(true);
        setLoading(false);
      }
    });
  }, [router, pathname]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/admin/login');
  };

  const menuItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: 'dashboard' },
    { name: 'Products', path: '/admin/products', icon: 'medication' },
    { name: 'Categories', path: '/admin/categories', icon: 'category' },
    { name: 'Dealers', path: '/admin/dealers', icon: 'storefront' },
    { name: 'Blogs', path: '/admin/blogs', icon: 'article' },
    { name: 'Gallery', path: '/admin/gallery', icon: 'photo_library' },
    { name: 'Media Library', path: '/admin/media', icon: 'perm_media' },
    { name: 'Social', path: '/admin/social', icon: 'share' },
    { name: 'Inquiries', path: '/admin/inquiries', icon: 'mail' },
    { name: 'Careers', path: '/admin/careers', icon: 'work' },
    { name: 'Settings', path: '/admin/settings', icon: 'settings' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFBFD] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  // Bypass layout wrapper for login page
  if (pathname?.startsWith('/admin/login')) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen bg-[#FAFBFD] text-[#1E293B] font-body-md antialiased overflow-hidden">
      {/* Sidebar */}
      <aside className={`bg-white border-r border-[#E2E8F0] flex flex-col transition-all duration-300 shrink-0 ${sidebarOpen ? 'w-64' : 'w-20'}`}>
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#E2E8F0]">
          {sidebarOpen && <span className="font-headline-md text-primary font-bold tracking-tight text-lg uppercase">Catlin CMS</span>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 text-primary hover:bg-[#FAFBFD] rounded-full mx-auto">
            <span className="material-symbols-outlined">menu</span>
          </button>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-3">
            {menuItems.map((item) => {
              const isActive = pathname.startsWith(item.path);
              return (
                <li key={item.name}>
                  <Link
                    href={item.path}
                    className={`flex items-center px-3 py-3 rounded-lg transition-colors ${
                      isActive ? 'bg-primary/10 text-primary font-semibold' : 'text-[#64748B] hover:bg-[#FAFBFD] hover:text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined">{item.icon}</span>
                    {sidebarOpen && <span className="ml-4 font-label-md">{item.name}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-[#E2E8F0]">
          <button onClick={handleLogout} className="flex items-center w-full px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
            <span className="material-symbols-outlined">logout</span>
            {sidebarOpen && <span className="ml-4 font-label-md">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-[#E2E8F0] flex items-center justify-between px-8 shadow-sm shrink-0">
          <h2 className="font-headline-md text-lg font-bold text-[#0F172A]">
            {menuItems.find(item => pathname.startsWith(item.path))?.name || 'Admin Portal'}
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base">admin_panel_settings</span>
              Administrator
            </span>
          </div>
        </header>
        <main className="grow overflow-y-auto p-8 bg-[#FAFBFD]">
          {children}
        </main>
      </div>
    </div>
  );
}
