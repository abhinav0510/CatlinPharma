import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const AdminLayout = () => {
  const { logout } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const menuItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: 'dashboard' },
    { name: 'Products', path: '/admin/products', icon: 'medication' },
    { name: 'Categories', path: '/admin/categories', icon: 'category' },
    { name: 'Media Library', path: '/admin/media', icon: 'perm_media' },
    { name: 'Social', path: '/admin/social', icon: 'share' },
    { name: 'Inquiries', path: '/admin/inquiries', icon: 'mail' },
    { name: 'Settings', path: '/admin/settings', icon: 'settings' }
  ];

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className={`bg-surface border-r border-outline-variant/30 flex flex-col transition-all duration-300 ${sidebarOpen ? 'w-64' : 'w-20'}`}>
        <div className="h-16 flex items-center justify-between px-4 border-b border-outline-variant/30">
          {sidebarOpen && <span className="font-headline-md text-primary font-bold tracking-tight">Catlin CMS</span>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 text-primary hover:bg-surface-container rounded-full mx-auto">
            <span className="material-symbols-outlined">menu</span>
          </button>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-3">
            {menuItems.map((item) => {
              const isActive = location.pathname.startsWith(item.path);
              return (
                <li key={item.name}>
                  <Link
                    to={item.path}
                    className={`flex items-center px-3 py-3 rounded-lg transition-colors ${
                      isActive ? 'bg-primary/10 text-primary' : 'text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined">{item.icon}</span>
                    {sidebarOpen && <span className="ml-4 font-label-md">{item.name}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-outline-variant/30">
          <button onClick={logout} className="flex items-center w-full px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
            <span className="material-symbols-outlined">logout</span>
            {sidebarOpen && <span className="ml-4 font-label-md">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-surface-container-lowest">
        <header className="h-16 bg-surface border-b border-outline-variant/30 flex items-center px-8 shadow-sm">
          <h2 className="text-title-lg font-title-lg text-on-surface">Admin Portal</h2>
        </header>
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
