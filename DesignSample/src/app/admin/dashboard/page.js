"use client";

import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../../utils/api';

export default function AdminDashboard() {
  const [dashboardData, setDashboardData] = useState({
    totalProducts: 0,
    activeProducts: 0,
    pendingInquiries: 0,
    websiteVisitors: '0'
  });
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboardStats = async () => {
      try {
        const res = await fetchApi('/api/dashboard/stats');
        if (res.ok) {
          setDashboardData(await res.json());
          setError('');
        } else {
          setError('Failed to load dashboard statistics.');
        }
      } catch (e) {
        console.error('Failed to fetch dashboard stats', e);
        setError('Error connecting to server.');
      }
    };
    loadDashboardStats();
  }, []);

  const stats = [
    { title: 'Total Products', value: (dashboardData.totalProducts ?? 0).toString(), icon: 'medication', color: 'bg-primary' },
    { title: 'Active Products', value: (dashboardData.activeProducts ?? 0).toString(), icon: 'check_circle', color: 'bg-secondary' },
    { title: 'Pending Inquiries', value: (dashboardData.pendingInquiries ?? 0).toString(), icon: 'mail', color: 'bg-tertiary' },
    { title: 'Website Visitors', value: (dashboardData.websiteVisitors ?? '0').toString(), icon: 'visibility', color: 'bg-[#0A6EBD]' }
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-primary mb-8 font-headline-lg">Dashboard Overview</h1>
      
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center gap-2">
          <span className="material-symbols-outlined text-base">error</span>
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <div key={stat.title} className="glass-panel p-6 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm flex items-center gap-4">
            <div className={`w-12 h-12 rounded-full ${stat.color} text-white flex items-center justify-center shrink-0`}>
              <span className="material-symbols-outlined">{stat.icon}</span>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1">{stat.title}</p>
              <h3 className="text-2xl font-bold text-[#0F172A]">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="glass-panel p-6 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
        <h2 className="text-lg font-bold text-primary mb-4 font-headline-md">Recent Activity</h2>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-4 p-4 hover:bg-[#FAFBFD] rounded-lg transition-colors border border-transparent hover:border-[#E2E8F0]">
              <div className="w-10 h-10 rounded-full bg-[#EBF3F9] flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-sm">history</span>
              </div>
              <div>
                <p className="text-sm font-medium text-[#1E293B]">System verification and configuration status initialized.</p>
                <p className="text-xs text-[#64748B]">Just now by System</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

