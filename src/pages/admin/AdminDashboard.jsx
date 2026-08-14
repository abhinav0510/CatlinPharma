import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../utils/api';

const AdminDashboard = () => {
  const [dashboardData, setDashboardData] = useState({
    totalProducts: 0,
    activeProducts: 0,
    pendingInquiries: 0,
    websiteVisitors: '0'
  });

  useEffect(() => {
    const loadDashboardStats = async () => {
      try {
        const res = await fetchApi('/api/dashboard/stats');
        if (res.ok) {
          setDashboardData(await res.json());
        }
      } catch (e) {
        console.error('Failed to fetch dashboard stats', e);
      }
    };
    loadDashboardStats();
  }, []);

  const stats = [
    { title: 'Total Products', value: dashboardData.totalProducts.toString(), icon: 'medication', color: 'bg-primary' },
    { title: 'Active Products', value: dashboardData.activeProducts.toString(), icon: 'check_circle', color: 'bg-secondary' },
    { title: 'Pending Inquiries', value: dashboardData.pendingInquiries.toString(), icon: 'mail', color: 'bg-tertiary' },
    { title: 'Website Visitors', value: dashboardData.websiteVisitors.toString(), icon: 'visibility', color: 'bg-blue-500' }
  ];

  return (
    <div>
      <h1 className="text-headline-lg font-headline-lg text-primary mb-8">Dashboard Overview</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <div key={stat.title} className="glass-panel p-6 rounded-2xl bg-white border border-outline-variant/30 shadow-sm flex items-center gap-4">
            <div className={`w-12 h-12 rounded-full ${stat.color} text-white flex items-center justify-center shrink-0`}>
              <span className="material-symbols-outlined">{stat.icon}</span>
            </div>
            <div>
              <p className="text-sm font-label-md text-on-surface-variant mb-1">{stat.title}</p>
              <h3 className="text-2xl font-bold text-on-surface">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="glass-panel p-6 rounded-2xl bg-white border border-outline-variant/30 shadow-sm">
        <h2 className="text-title-lg font-title-lg text-primary mb-4">Recent Activity</h2>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-4 p-4 hover:bg-surface-container-lowest rounded-lg transition-colors border border-transparent hover:border-outline-variant/30">
              <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-sm">history</span>
              </div>
              <div>
                <p className="text-sm font-body-md text-on-surface">Product <span className="font-bold">Amoxicillin 500mg</span> was updated</p>
                <p className="text-xs text-on-surface-variant">2 hours ago by Super Admin</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
