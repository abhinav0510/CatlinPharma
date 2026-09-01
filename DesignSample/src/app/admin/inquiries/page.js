"use client";

import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../../utils/api';

export default function AdminInquiries() {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL'); // ALL, CAREERS, CONTACT
  const [selectedInquiry, setSelectedInquiry] = useState(null);

  const loadInquiries = async () => {
    try {
      setError('');
      const response = await fetchApi('/api/inquiries');
      if (response.ok) {
        const data = await response.json();
        setInquiries(data);
      } else {
        const data = await response.json().catch(() => ({}));
        setError(data.error || 'Failed to load inquiries.');
      }
    } catch (err) {
      console.error('Failed to load inquiries', err);
      setError('Network error loading inquiries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadInquiries();
    });
  }, []);

  const markAsRead = async (id) => {
    try {
      const response = await fetchApi(`/api/inquiries/${id}/read`, { method: 'PUT' });
      if (response.ok) {
        setInquiries(inquiries.map(i => i.id === id ? { ...i, read: true } : i));
        if (selectedInquiry && selectedInquiry.id === id) {
          setSelectedInquiry({ ...selectedInquiry, read: true });
        }
      } else {
        const data = await response.json().catch(() => ({}));
        setError(data.error || 'Failed to mark inquiry as read.');
      }
    } catch (err) {
      console.error('Failed to mark as read', err);
      setError('Network error marking inquiry as read.');
    }
  };

  const deleteInquiry = async (id) => {
    if (window.confirm('Are you sure you want to delete this inquiry?')) {
      try {
        const response = await fetchApi(`/api/inquiries/${id}`, { method: 'DELETE' });
        if (response.ok) {
          setInquiries(inquiries.filter(i => i.id !== id));
          if (selectedInquiry && selectedInquiry.id === id) {
            setSelectedInquiry(null);
          }
        } else {
          const data = await response.json().catch(() => ({}));
          setError(data.error || 'Failed to delete inquiry.');
        }
      } catch (err) {
        console.error('Failed to delete inquiry', err);
        setError('Network error deleting inquiry.');
      }
    }
  };

  const handleRowClick = (inquiry) => {
    setSelectedInquiry(inquiry);
    if (!inquiry.read) {
      markAsRead(inquiry.id);
    }
  };

  const filteredInquiries = inquiries.filter(i => {
    if (filter === 'ALL') return true;
    return i.type === filter;
  });

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] bg-white rounded-3xl border border-[#E2E8F0] shadow-sm overflow-hidden">
      {/* Error Notification Banner */}
      {error && (
        <div className="bg-red-50 border-b border-red-200 text-red-700 px-6 py-3 text-xs font-semibold flex justify-between items-center shrink-0">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-red-700 hover:text-red-900 font-bold ml-4">✕</button>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center p-6 border-b border-[#E2E8F0] bg-[#FAFBFD] flex-wrap gap-4 shrink-0">
        <h1 className="text-xl font-bold text-primary font-headline-lg">Inquiries Inbox</h1>
        <div className="flex gap-1.5 bg-[#F1F5F9] p-1 rounded-xl border border-[#E2E8F0]">
          <button 
            onClick={() => setFilter('ALL')} 
            className={`px-4 py-2 rounded-lg font-semibold text-xs transition-all ${filter === 'ALL' ? 'bg-primary text-white shadow-sm' : 'text-[#64748B] hover:bg-white/50'}`}
          >
            All
          </button>
          <button 
            onClick={() => setFilter('CAREERS')} 
            className={`px-4 py-2 rounded-lg font-semibold text-xs transition-all ${filter === 'CAREERS' ? 'bg-primary text-white shadow-sm' : 'text-[#64748B] hover:bg-white/50'}`}
          >
            Careers
          </button>
          <button 
            onClick={() => setFilter('CONTACT')} 
            className={`px-4 py-2 rounded-lg font-semibold text-xs transition-all ${filter === 'CONTACT' ? 'bg-primary text-white shadow-sm' : 'text-[#64748B] hover:bg-white/50'}`}
          >
            Contact
          </button>
        </div>
      </div>

      <div className="flex flex-grow overflow-hidden">
        {/* List Pane */}
        <div className="w-1/3 border-r border-[#E2E8F0] bg-[#FAFBFD] overflow-y-auto shrink-0 min-w-[280px]">
          {loading ? (
            <div className="p-8 text-center text-[#64748B] font-semibold text-sm">Loading...</div>
          ) : filteredInquiries.length === 0 ? (
            <div className="p-8 text-center text-[#64748B] font-semibold text-sm">No inquiries found.</div>
          ) : (
            filteredInquiries.map(inquiry => (
              <div 
                key={inquiry.id} 
                onClick={() => handleRowClick(inquiry)}
                className={`p-5 border-b border-[#E2E8F0] cursor-pointer transition-colors relative ${selectedInquiry?.id === inquiry.id ? 'bg-[#EBF3F9]/60 border-l-4 border-l-primary' : 'hover:bg-white'}`}
              >
                <div className="flex justify-between items-start mb-1 gap-2">
                  <h3 className={`text-sm truncate ${!inquiry.read ? 'font-bold text-primary' : 'font-semibold text-[#334155]'}`}>{inquiry.name}</h3>
                  <span className="text-[10px] font-bold text-[#94A3B8] shrink-0">
                    {new Date(inquiry.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <p className="text-xs text-[#64748B] font-medium truncate">{inquiry.subject}</p>
                  {!inquiry.read && (
                    <span className="w-2.5 h-2.5 rounded-full bg-secondary shrink-0 animate-pulse"></span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Detail Pane */}
        <div className="w-2/3 bg-white p-8 overflow-y-auto">
          {selectedInquiry ? (
            <div className="max-w-3xl">
              <div className="flex justify-between items-start mb-8 flex-wrap gap-4 border-b border-[#F1F5F9] pb-6">
                <div>
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <h2 className="text-xl font-bold text-[#0F172A] font-headline-md">{selectedInquiry.subject}</h2>
                    <span className="bg-[#EBF3F9] text-primary text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border border-primary/10">
                      {selectedInquiry.type}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#94A3B8]">
                    Received on {new Date(selectedInquiry.createdAt).toLocaleString()}
                  </p>
                </div>
                <button 
                  onClick={() => deleteInquiry(selectedInquiry.id)}
                  className="text-red-500 hover:bg-red-50 p-2.5 rounded-xl border border-transparent hover:border-red-100 transition-colors"
                  title="Delete"
                >
                  <span className="material-symbols-outlined text-xl block">delete</span>
                </button>
              </div>

              <div className="bg-[#FAFBFD] p-6 rounded-2xl border border-[#CBD5E1] mb-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <span className="block text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider mb-1">From</span>
                  <p className="text-sm font-bold text-[#334155]">{selectedInquiry.name}</p>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider mb-1">Email Address</span>
                  <a href={`mailto:${selectedInquiry.email}`} className="text-sm font-bold text-primary hover:underline">{selectedInquiry.email}</a>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider mb-1">Phone Number</span>
                  <p className="text-sm font-bold text-[#334155]">{selectedInquiry.phone}</p>
                </div>
                {selectedInquiry.additionalInfo && (
                  <div className="col-span-1 sm:col-span-3 border-t border-[#E2E8F0] pt-4">
                    <span className="block text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider mb-1">Additional Information</span>
                    <p className="text-sm text-[#475569] font-medium">{selectedInquiry.additionalInfo}</p>
                  </div>
                )}
              </div>

              <div>
                <span className="block text-xs font-bold text-[#94A3B8] uppercase tracking-wider mb-3">Message Content</span>
                <div className="bg-[#FAFBFD] p-6 rounded-2xl border border-[#CBD5E1] whitespace-pre-wrap text-sm text-[#334155] leading-relaxed font-medium">
                  {selectedInquiry.message}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-[#94A3B8]">
              <span className="material-symbols-outlined text-6xl mb-4 opacity-30">mail</span>
              <p className="font-bold text-base text-[#64748B]">Select an inquiry to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
