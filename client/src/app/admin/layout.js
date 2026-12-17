"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { fetchApi } from '../../utils/api';
import { useSettings } from '../../hooks/useSettings';
import { ROLES, hasRole } from '../../components/admin/roles';
import { forgetFieldData } from '../../utils/fieldQueue';
import Bell from '../../components/admin/Bell';

/** 'for' in the menu lists the codes of the roles that see an entry; the default is everyone who edits the website. */
export default function AdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 768);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState(null);
  const { brand, settings } = useSettings();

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

  const signedIn = isAuthenticated && !pathname?.startsWith('/admin/login');
  useEffect(() => {
    if (!signedIn) return;
    fetchApi('/api/account')
      .then((res) => (res.ok ? res.json() : null))
      .then(setAccount)
      .catch(() => {});
  }, [signedIn]);

  const mustChoose = signedIn && account?.passwordTemporary;
  useEffect(() => {
    if (mustChoose && pathname !== '/admin/team') router.replace('/admin/team');
  }, [mustChoose, pathname, router]);

  const handleLogout = () => {
    forgetFieldData();
    localStorage.removeItem('token');
    router.push('/admin/login');
  };

  const menuItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: 'dashboard', for: 'SABE' },
    { name: 'Approvals', path: '/admin/approvals', icon: 'task_alt', for: 'SAMBQ' },
    { name: 'Analytics', path: '/admin/analytics', icon: 'monitoring', for: 'SAMR', module: 'module_analytics' },
    { group: 'Field work', name: 'My day', path: '/admin/field', icon: 'today', for: 'SAMR', module: 'module_field' },
    { name: 'Tour plan', path: '/admin/plan', icon: 'calendar_month', for: 'SAMR', module: 'module_field' },
    { name: 'Team activity', path: '/admin/visits', icon: 'pin_drop', for: 'SAMR', module: 'module_field' },
    { name: 'Market audit (RCPA)', path: '/admin/rcpa', icon: 'fact_check', for: 'SAMR', module: 'module_field' },
    { name: 'Leave and expenses', path: '/admin/claims', icon: 'payments', for: 'SAMRB', module: 'module_field' },
    { group: 'Customers and sales', name: 'Doctors', path: '/admin/doctors', icon: 'stethoscope', for: 'SAMR', module: 'module_crm' },
    { name: 'Customers', path: '/admin/customers', icon: 'groups', for: 'SABMR', module: ['module_crm', 'billing_enabled'] },
    { name: 'Leads', path: '/admin/leads', icon: 'filter_alt', for: 'SABMR', module: 'module_crm' },
    { name: 'Orders', path: '/admin/orders', icon: 'shopping_cart', for: 'SABMR', module: 'module_distribution' },
    { name: 'Schemes', path: '/admin/schemes', icon: 'sell', for: 'SABMR', module: 'module_distribution' },
    { name: 'Stockists', path: '/admin/distributors', icon: 'warehouse', for: 'SABMR', module: 'module_distribution' },
    { name: 'Promotion', path: '/admin/promotion', icon: 'campaign', for: 'SAMRQ', module: 'module_promotion' },
    { name: 'Samples', path: '/admin/samples', icon: 'redeem', for: 'SAMRB', module: 'module_promotion' },
    { group: 'Factory and billing', name: 'Production', path: '/admin/production', icon: 'factory', for: 'SAPQ', factory: true },
    { name: 'Billing', path: '/admin/billing', icon: 'receipt_long', for: 'SAB', module: 'billing_enabled' },
    { name: 'Stock', path: '/admin/stock', icon: 'inventory_2', for: 'SAB', module: 'billing_enabled' },
    { name: 'Reports', path: '/admin/reports', icon: 'bar_chart', for: 'SA', module: 'billing_enabled' },
    { group: 'Website', name: 'Inquiries', path: '/admin/inquiries', icon: 'mail', for: 'SA' },
    { name: 'Products', path: '/admin/products', icon: 'medication' },
    { name: 'Categories', path: '/admin/categories', icon: 'category' },
    { name: 'Dealers', path: '/admin/dealers', icon: 'storefront' },
    { name: 'Blogs', path: '/admin/blogs', icon: 'article' },
    { name: 'Gallery', path: '/admin/gallery', icon: 'photo_library' },
    { name: 'Media Library', path: '/admin/media', icon: 'perm_media' },
    { name: 'Careers', path: '/admin/careers', icon: 'work' },
    { group: 'Company', name: 'Organisation', path: '/admin/organisation', icon: 'account_tree', for: 'SAM' },
    { name: 'Import', path: '/admin/import', icon: 'upload_file', for: 'SA' },
    { name: 'Settings', path: '/admin/settings', icon: 'settings', for: 'SA' },
    { name: 'Team & password', path: '/admin/team', icon: 'manage_accounts', for: 'SABEPQMR' },
    { name: 'Activity log', path: '/admin/activity', icon: 'history', for: 'S' }
  ].reduce((items, item) => [...items, { ...item, group: item.group || (items.length > 2 ? items.at(-1).group : undefined) }], [])
    .filter((item) => hasRole(account, item.for || 'SAE') && [item.module || []].flat().every((m, i, all) => all.length > 1 || settings[m] !== 'false')
      && !(Array.isArray(item.module) && item.module.every((m) => settings[m] === 'false')) && !(item.factory && settings.business_type !== 'MANUFACTURER'));
  const isAt = (path) => pathname === path || pathname?.startsWith(`${path}/`);
  // On a phone the open menu covers the page, so it closes after a choice
  const closeOnPhone = () => window.innerWidth < 768 && setSidebarOpen(false);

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
    <div className="flex h-screen bg-[#FAFBFD] text-[#1E293B] font-body-md antialiased overflow-hidden print:block print:h-auto print:overflow-visible print:bg-white">
      {/* Sidebar */}
      <aside className={`print:hidden bg-white border-r border-[#E2E8F0] flex flex-col transition-all duration-300 shrink-0 max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:shadow-xl ${sidebarOpen ? 'w-64' : 'w-20 max-md:hidden'}`}>
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#E2E8F0]">
          {sidebarOpen && <span className="font-headline-md text-primary font-bold tracking-tight text-lg uppercase">{brand.short} admin</span>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 text-primary hover:bg-[#FAFBFD] rounded-full mx-auto" aria-label="Collapse menu">
            <span className="material-symbols-outlined">menu</span>
          </button>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-3">
            {menuItems.map((item, i) => {
              const isActive = isAt(item.path);
              return (
                <li key={item.name}>
                  {item.group && item.group !== menuItems[i - 1]?.group && (sidebarOpen ? <p className="px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">{item.group}</p> : <hr className="my-2 border-[#E2E8F0]" />)}
                  <Link
                    href={item.path}
                    onClick={closeOnPhone}
                    title={item.name}
                    className={`flex items-center px-3 py-2.5 rounded-lg transition-colors ${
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

      {sidebarOpen && <button aria-label="Close menu" onClick={() => setSidebarOpen(false)} className="md:hidden print:hidden fixed inset-0 z-30 bg-slate-900/40" />}
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden print:block print:overflow-visible">
        <header className="print:hidden h-16 bg-white border-b border-[#E2E8F0] flex items-center justify-between px-4 sm:px-8 gap-4 shadow-sm shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 -ml-2 text-primary" aria-label="Open menu"><span className="material-symbols-outlined">menu</span></button>
            <h2 className="font-headline-md text-lg font-bold text-[#0F172A] truncate">{menuItems.find((item) => isAt(item.path))?.name || 'Admin Portal'}</h2>
          </div>
          <div className="flex items-center gap-2">
            {account && <Bell />}
            <span className="max-sm:hidden text-sm font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base">admin_panel_settings</span>
              {account ? `${account.name} (${ROLES[account.role].label})` : 'Signed in'}
            </span>
          </div>
        </header>
        <main className="grow overflow-y-auto p-4 sm:p-8 bg-[#FAFBFD] print:overflow-visible print:p-0 print:bg-white">
          {children}
        </main>
      </div>
    </div>
  );
}
