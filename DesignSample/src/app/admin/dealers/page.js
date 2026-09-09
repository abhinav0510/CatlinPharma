"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { fetchApi } from '../../../utils/api';

export default function AdminDealers() {
  const [dealers, setDealers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  // Modal States
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedDealer, setSelectedDealer] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Form State
  const initialForm = {
    id: null,
    dealerCode: '',
    name: '',
    contactPerson: '',
    mobileNumber: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pinCode: '',
    isActive: true,
  };
  const [formData, setFormData] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});

  const showToast = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: '', type: 'success' });
    }, 4000);
  };

  // Load Dealers from API
  const loadDealers = async () => {
    setLoading(true);
    try {
      const response = await fetchApi('/api/admin/dealers');
      if (response.ok) {
        const data = await response.json();
        setDealers(Array.isArray(data) ? data : []);
      } else {
        const err = await response.json().catch(() => ({}));
        showToast(err.error || 'Failed to load dealers', 'error');
      }
    } catch (err) {
      console.error('Error fetching dealers:', err);
      showToast('Error connecting to dealer server', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadDealers();
    });
  }, []);

  // Filtered Dealers
  const filteredDealers = useMemo(() => {
    return dealers.filter((dealer) => {
      // Status filter
      if (statusFilter === 'ACTIVE' && !dealer.isActive) return false;
      if (statusFilter === 'INACTIVE' && dealer.isActive) return false;

      // Search filter (name, dealer code, mobile, city, contact person)
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase().trim();
        const matchesName = dealer.name?.toLowerCase().includes(term);
        const matchesCode = dealer.dealerCode?.toLowerCase().includes(term);
        const matchesMobile = dealer.mobileNumber?.toLowerCase().includes(term);
        const matchesCity = dealer.city?.toLowerCase().includes(term);
        const matchesContact = dealer.contactPerson?.toLowerCase().includes(term);
        const matchesState = dealer.state?.toLowerCase().includes(term);
        return matchesName || matchesCode || matchesMobile || matchesCity || matchesContact || matchesState;
      }

      return true;
    });
  }, [dealers, statusFilter, searchTerm]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = dealers.length;
    const active = dealers.filter(d => d.isActive).length;
    const inactive = dealers.filter(d => !d.isActive).length;
    const distinctCities = new Set(dealers.map(d => d.city?.trim().toLowerCase()).filter(Boolean)).size;
    return { total, active, inactive, distinctCities };
  }, [dealers]);

  // Form Validation
  const validateForm = () => {
    const errors = {};
    if (!formData.name?.trim()) errors.name = 'Dealer/Business Name is required';
    if (!formData.contactPerson?.trim()) errors.contactPerson = 'Contact Person Name is required';
    
    if (!formData.mobileNumber?.trim()) {
      errors.mobileNumber = 'Mobile Number is required';
    } else {
      const phoneRegex = /^[+]?[0-9\s-]{7,20}$/;
      if (!phoneRegex.test(formData.mobileNumber.trim())) {
        errors.mobileNumber = 'Invalid mobile number format (e.g. +91 9876543210)';
      }
    }

    if (!formData.email?.trim()) {
      errors.email = 'Email Address is required';
    } else {
      const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
      if (!emailRegex.test(formData.email.trim())) {
        errors.email = 'Invalid email address';
      }
    }

    if (!formData.address?.trim()) errors.address = 'Street Address is required';
    if (!formData.city?.trim()) errors.city = 'City is required';
    if (!formData.state?.trim()) errors.state = 'State is required';
    
    if (!formData.pinCode?.trim()) {
      errors.pinCode = 'PIN Code is required';
    } else {
      const pinRegex = /^[0-9A-Za-z\s-]{3,10}$/;
      if (!pinRegex.test(formData.pinCode.trim())) {
        errors.pinCode = 'Invalid PIN Code format';
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Open Add Dealer Form
  const handleOpenAdd = () => {
    setFormData(initialForm);
    setFormErrors({});
    setIsEditing(false);
    setIsFormModalOpen(true);
  };

  // Open Edit Dealer Form
  const handleOpenEdit = (dealer) => {
    setFormData({
      id: dealer.id,
      dealerCode: dealer.dealerCode || '',
      name: dealer.name || '',
      contactPerson: dealer.contactPerson || '',
      mobileNumber: dealer.mobileNumber || '',
      email: dealer.email || '',
      address: dealer.address || '',
      city: dealer.city || '',
      state: dealer.state || '',
      pinCode: dealer.pinCode || '',
      isActive: dealer.isActive ?? true,
    });
    setFormErrors({});
    setIsEditing(true);
    setIsFormModalOpen(true);
  };

  // Open Details Modal
  const handleOpenDetails = (dealer) => {
    setSelectedDealer(dealer);
    setIsDetailsModalOpen(true);
  };

  // Open Delete Confirmation Modal
  const handleOpenDelete = (dealer) => {
    setSelectedDealer(dealer);
    setIsDeleteModalOpen(true);
  };

  // Submit Add or Edit Form
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const method = isEditing ? 'PUT' : 'POST';
      const endpoint = isEditing ? `/api/admin/dealers/${formData.id}` : '/api/admin/dealers';

      const payload = {
        name: formData.name.trim(),
        dealerCode: formData.dealerCode?.trim() || null,
        contactPerson: formData.contactPerson.trim(),
        mobileNumber: formData.mobileNumber.trim(),
        email: formData.email.trim(),
        address: formData.address.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        pinCode: formData.pinCode.trim(),
        isActive: formData.isActive,
      };

      const response = await fetchApi(endpoint, {
        method,
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        showToast(isEditing ? 'Dealer updated successfully!' : 'Dealer added successfully!', 'success');
        setIsFormModalOpen(false);
        loadDealers();
      } else {
        const errorData = await response.json().catch(() => ({}));
        showToast(errorData.error || 'Failed to save dealer', 'error');
      }
    } catch (err) {
      console.error('Submit error:', err);
      showToast('Error saving dealer', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle Dealer Active / Inactive Status
  const handleToggleStatus = async (dealer) => {
    try {
      const response = await fetchApi(`/api/admin/dealers/${dealer.id}/status`, {
        method: 'PATCH',
      });
      if (response.ok) {
        const updated = await response.json();
        setDealers(prev => prev.map(d => d.id === updated.id ? updated : d));
        showToast(`Dealer ${updated.isActive ? 'activated' : 'deactivated'} successfully!`, 'success');
        if (selectedDealer && selectedDealer.id === updated.id) {
          setSelectedDealer(updated);
        }
      } else {
        const err = await response.json().catch(() => ({}));
        showToast(err.error || 'Failed to change dealer status', 'error');
      }
    } catch (err) {
      console.error('Status toggle error:', err);
      showToast('Error changing dealer status', 'error');
    }
  };

  // Confirm Soft Delete / Deactivate Dealer
  const handleConfirmDelete = async () => {
    if (!selectedDealer) return;
    setSubmitting(true);
    try {
      const response = await fetchApi(`/api/admin/dealers/${selectedDealer.id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        showToast(`Dealer "${selectedDealer.name}" deactivated and removed successfully!`, 'success');
        setIsDeleteModalOpen(false);
        setSelectedDealer(null);
        loadDealers();
      } else {
        const errorData = await response.json().catch(() => ({}));
        showToast(errorData.error || 'Failed to remove dealer', 'error');
      }
    } catch (err) {
      console.error('Delete error:', err);
      showToast('Error removing dealer', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {notification.show && (
        <div className="fixed top-6 right-6 z-50 animate-bounce">
          <div className={`flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-lg border text-sm font-medium ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}>
            <span className="material-symbols-outlined text-lg">
              {notification.type === 'success' ? 'check_circle' : 'error'}
            </span>
            <span>{notification.message}</span>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] font-headline-md tracking-tight flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-28px">storefront</span>
            Dealer Management
          </h1>
          <p className="text-sm text-[#64748B] mt-1 font-medium">
            Manage authorized distribution partners, retail stockists, and franchise contacts.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadDealers}
            disabled={loading}
            title="Refresh list"
            className="p-2.5 text-[#475569] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-xl transition-colors shadow-sm disabled:opacity-50"
          >
            <span className={`material-symbols-outlined text-xl ${loading ? 'animate-spin' : ''}`}>
              refresh
            </span>
          </button>
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary/95 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-sm hover:shadow active:scale-95"
          >
            <span className="material-symbols-outlined text-lg">add_circle</span>
            Add Dealer
          </button>
        </div>
      </div>

      {/* Summary Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-primary shrink-0">
            <span className="material-symbols-outlined text-24px">store</span>
          </div>
          <div>
            <div className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Total Dealers</div>
            <div className="text-2xl font-black text-[#0F172A] mt-0.5">{metrics.total}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <span className="material-symbols-outlined text-24px">check_circle</span>
          </div>
          <div>
            <div className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Active Partners</div>
            <div className="text-2xl font-black text-emerald-700 mt-0.5">{metrics.active}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <span className="material-symbols-outlined text-24px">pause_circle</span>
          </div>
          <div>
            <div className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Inactive / Paused</div>
            <div className="text-2xl font-black text-amber-700 mt-0.5">{metrics.inactive}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
            <span className="material-symbols-outlined text-24px">location_city</span>
          </div>
          <div>
            <div className="text-xs font-semibold text-[#64748B] uppercase tracking-wider">Cities Covered</div>
            <div className="text-2xl font-black text-[#0F172A] mt-0.5">{metrics.distinctCities}</div>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        {/* Filters & Search Header */}
        <div className="p-5 border-b border-[#E2E8F0] bg-[#FAFBFD] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="relative grow max-w-md">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8] text-lg">
              search
            </span>
            <input
              type="text"
              placeholder="Search by name, code, phone, or city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-white border border-[#CBD5E1] rounded-xl text-sm focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569]"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center bg-white border border-[#CBD5E1] rounded-xl p-1 shadow-xs">
              <button
                onClick={() => setStatusFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === 'ALL'
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                All ({metrics.total})
              </button>
              <button
                onClick={() => setStatusFilter('ACTIVE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === 'ACTIVE'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Active ({metrics.active})
              </button>
              <button
                onClick={() => setStatusFilter('INACTIVE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === 'INACTIVE'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Inactive ({metrics.inactive})
              </button>
            </div>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-212.5">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-white text-[#64748B] text-xs font-semibold uppercase tracking-wider">
                <th className="py-4 px-5">Dealer Code</th>
                <th className="py-4 px-5">Dealer / Business Name</th>
                <th className="py-4 px-5">Contact Info</th>
                <th className="py-4 px-5">Location</th>
                <th className="py-4 px-5 text-center">Status</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-16 text-center">
                    <div className="inline-flex flex-col items-center gap-3">
                      <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                      <span className="text-xs font-medium text-[#64748B]">Loading dealers...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredDealers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                      <div className="w-14 h-14 rounded-full bg-[#F1F5F9] flex items-center justify-center text-[#94A3B8] mb-3">
                        <span className="material-symbols-outlined text-28px">storefront</span>
                      </div>
                      <h3 className="text-base font-bold text-[#0F172A]">No dealers found</h3>
                      <p className="text-xs text-[#64748B] mt-1 text-center">
                        {searchTerm || statusFilter !== 'ALL'
                          ? 'Try adjusting your search criteria or filter to locate dealers.'
                          : 'No dealers registered yet. Click below to add your first dealer.'}
                      </p>
                      {searchTerm || statusFilter !== 'ALL' ? (
                        <button
                          onClick={() => { setSearchTerm(''); setStatusFilter('ALL'); }}
                          className="mt-4 px-4 py-2 bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] rounded-xl text-xs font-semibold transition-colors"
                        >
                          Clear Filters
                        </button>
                      ) : (
                        <button
                          onClick={handleOpenAdd}
                          className="mt-4 px-4 py-2 bg-primary text-white hover:bg-primary/95 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <span className="material-symbols-outlined text-base">add</span>
                          Add First Dealer
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredDealers.map((dealer) => (
                  <tr key={dealer.id} className="hover:bg-[#FAFBFD] transition-colors group">
                    {/* Dealer Code */}
                    <td className="py-4 px-5">
                      <span className="inline-flex items-center font-mono font-bold text-xs px-2.5 py-1 rounded-md bg-[#EFF6FF] text-secondary border border-[#BFDBFE]">
                        {dealer.dealerCode}
                      </span>
                    </td>

                    {/* Business Name & Contact Person */}
                    <td className="py-4 px-5">
                      <div className="font-bold text-[#0F172A] text-sm group-hover:text-primary transition-colors flex items-center gap-1.5">
                        {dealer.name}
                      </div>
                      <div className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5 font-medium">
                        <span className="material-symbols-outlined text-sm">person</span>
                        {dealer.contactPerson}
                      </div>
                    </td>

                    {/* Contact Info (Mobile & Email) */}
                    <td className="py-4 px-5 text-xs text-[#475569]">
                      <div className="flex items-center gap-1.5 font-mono font-medium">
                        <span className="material-symbols-outlined text-sm text-[#94A3B8]">call</span>
                        <a href={`tel:${dealer.mobileNumber}`} className="hover:text-primary transition-colors">
                          {dealer.mobileNumber}
                        </a>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#64748B] mt-1 truncate max-w-50">
                        <span className="material-symbols-outlined text-sm text-[#94A3B8]">mail</span>
                        <a href={`mailto:${dealer.email}`} className="hover:text-primary transition-colors truncate">
                          {dealer.email}
                        </a>
                      </div>
                    </td>

                    {/* Location */}
                    <td className="py-4 px-5 text-xs text-[#475569]">
                      <div className="font-semibold text-[#0F172A] flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm text-secondary">location_on</span>
                        {dealer.city}, {dealer.state}
                      </div>
                      <div className="text-[#94A3B8] font-mono mt-0.5 ml-4">
                        PIN: {dealer.pinCode}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-4 px-5 text-center">
                      <button
                        onClick={() => handleToggleStatus(dealer)}
                        title="Click to toggle status"
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          dealer.isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${dealer.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                        {dealer.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5 opacity-90 group-hover:opacity-100">
                        {/* View Details */}
                        <button
                          onClick={() => handleOpenDetails(dealer)}
                          title="View Dealer Details"
                          className="p-1.5 text-[#64748B] hover:text-primary hover:bg-[#EFF6FF] rounded-lg transition-colors"
                        >
                          <span className="material-symbols-outlined text-lg">visibility</span>
                        </button>
                        {/* Edit Dealer */}
                        <button
                          onClick={() => handleOpenEdit(dealer)}
                          title="Edit Dealer Information"
                          className="p-1.5 text-[#64748B] hover:text-secondary hover:bg-[#EFF6FF] rounded-lg transition-colors"
                        >
                          <span className="material-symbols-outlined text-lg">edit</span>
                        </button>
                        {/* Delete Dealer */}
                        <button
                          onClick={() => handleOpenDelete(dealer)}
                          title="Deactivate & Remove Dealer"
                          className="p-1.5 text-[#64748B] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <span className="material-symbols-outlined text-lg">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        {!loading && filteredDealers.length > 0 && (
          <div className="p-4 bg-[#FAFBFD] border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
            <div>
              Showing <span className="font-bold text-[#0F172A]">{filteredDealers.length}</span> of <span className="font-bold text-[#0F172A]">{dealers.length}</span> registered dealers
            </div>
            <div className="flex items-center gap-1.5 text-[#94A3B8]">
              <span className="material-symbols-outlined text-sm">security</span>
              Admin Protected Records
            </div>
          </div>
        )}
      </div>

      {/* ─── MODAL: Add / Edit Dealer ────────────────────────────────────────────── */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-[#E2E8F0] overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#FAFBFD]">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-primary text-24px">
                  {isEditing ? 'edit_note' : 'add_business'}
                </span>
                <h3 className="font-headline-md font-bold text-lg text-[#0F172A]">
                  {isEditing ? `Edit Dealer (${formData.dealerCode})` : 'Add New Dealer'}
                </h3>
              </div>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 text-[#94A3B8] hover:text-[#475569] hover:bg-[#F1F5F9] rounded-lg transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Business Name */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-1.5">
                    Dealer / Business Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Apex Pharma Distributors Pvt Ltd"
                    className={`w-full px-4 py-2.5 bg-[#FAFBFD] border rounded-xl text-sm focus:outline-none focus:ring-1 transition-colors ${
                      formErrors.name
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                        : 'border-[#CBD5E1] focus:border-secondary focus:ring-secondary'
                    }`}
                  />
                  {formErrors.name && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.name}</p>
                  )}
                </div>

                {/* Dealer Code (Optional or custom) */}
                <div>
                  <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-1.5">
                    Dealer Code <span className="text-xs font-normal text-[#94A3B8] lowercase">(optional - auto generated)</span>
                  </label>
                  <input
                    type="text"
                    value={formData.dealerCode}
                    onChange={(e) => setFormData({ ...formData, dealerCode: e.target.value.toUpperCase() })}
                    placeholder="e.g. DLR-1001 (Auto if blank)"
                    className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl text-sm font-mono uppercase focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors"
                  />
                </div>

                {/* Contact Person */}
                <div>
                  <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-1.5">
                    Contact Person Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.contactPerson}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    placeholder="e.g. Rajesh Sharma"
                    className={`w-full px-4 py-2.5 bg-[#FAFBFD] border rounded-xl text-sm focus:outline-none focus:ring-1 transition-colors ${
                      formErrors.contactPerson
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                        : 'border-[#CBD5E1] focus:border-secondary focus:ring-secondary'
                    }`}
                  />
                  {formErrors.contactPerson && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.contactPerson}</p>
                  )}
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-1.5">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={formData.mobileNumber}
                    onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                    placeholder="e.g. +91 98765 43210"
                    className={`w-full px-4 py-2.5 bg-[#FAFBFD] border rounded-xl text-sm focus:outline-none focus:ring-1 transition-colors ${
                      formErrors.mobileNumber
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                        : 'border-[#CBD5E1] focus:border-secondary focus:ring-secondary'
                    }`}
                  />
                  {formErrors.mobileNumber && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.mobileNumber}</p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-1.5">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. dealer@domain.com"
                    className={`w-full px-4 py-2.5 bg-[#FAFBFD] border rounded-xl text-sm focus:outline-none focus:ring-1 transition-colors ${
                      formErrors.email
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                        : 'border-[#CBD5E1] focus:border-secondary focus:ring-secondary'
                    }`}
                  />
                  {formErrors.email && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.email}</p>
                  )}
                </div>

                {/* Street Address */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-1.5">
                    Physical Address <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows="2"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="e.g. Plot No 42, Commercial Complex, MG Road"
                    className={`w-full px-4 py-2 bg-[#FAFBFD] border rounded-xl text-sm focus:outline-none focus:ring-1 transition-colors ${
                      formErrors.address
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                        : 'border-[#CBD5E1] focus:border-secondary focus:ring-secondary'
                    }`}
                  />
                  {formErrors.address && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.address}</p>
                  )}
                </div>

                {/* City */}
                <div>
                  <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-1.5">
                    City <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. Mumbai"
                    className={`w-full px-4 py-2.5 bg-[#FAFBFD] border rounded-xl text-sm focus:outline-none focus:ring-1 transition-colors ${
                      formErrors.city
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                        : 'border-[#CBD5E1] focus:border-secondary focus:ring-secondary'
                    }`}
                  />
                  {formErrors.city && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.city}</p>
                  )}
                </div>

                {/* State */}
                <div>
                  <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-1.5">
                    State <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    placeholder="e.g. Maharashtra"
                    className={`w-full px-4 py-2.5 bg-[#FAFBFD] border rounded-xl text-sm focus:outline-none focus:ring-1 transition-colors ${
                      formErrors.state
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                        : 'border-[#CBD5E1] focus:border-secondary focus:ring-secondary'
                    }`}
                  />
                  {formErrors.state && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.state}</p>
                  )}
                </div>

                {/* PIN Code */}
                <div>
                  <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-1.5">
                    PIN Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.pinCode}
                    onChange={(e) => setFormData({ ...formData, pinCode: e.target.value })}
                    placeholder="e.g. 400051"
                    className={`w-full px-4 py-2.5 bg-[#FAFBFD] border rounded-xl text-sm focus:outline-none focus:ring-1 transition-colors font-mono ${
                      formErrors.pinCode
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                        : 'border-[#CBD5E1] focus:border-secondary focus:ring-secondary'
                    }`}
                  />
                  {formErrors.pinCode && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.pinCode}</p>
                  )}
                </div>

                {/* Active Status Checkbox */}
                <div className="flex items-center gap-3 pt-6">
                  <input
                    type="checkbox"
                    id="isActiveCheckbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 text-primary rounded border-[#CBD5E1] focus:ring-secondary"
                  />
                  <label htmlFor="isActiveCheckbox" className="text-sm font-semibold text-[#0F172A] cursor-pointer select-none">
                    Active Dealer Status
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl border border-[#CBD5E1] text-[#475569] hover:bg-[#FAFBFD] font-semibold text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/95 text-white font-semibold text-sm transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>}
                  {submitting ? 'Saving...' : isEditing ? 'Update Dealer' : 'Save Dealer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: Dealer Details Inspector ───────────────────────────────────── */}
      {isDetailsModalOpen && selectedDealer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-[#E2E8F0] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#FAFBFD]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-20px">storefront</span>
                </div>
                <div>
                  <h3 className="font-headline-md font-bold text-base text-[#0F172A]">
                    {selectedDealer.name}
                  </h3>
                  <span className="font-mono text-xs font-bold text-secondary">
                    {selectedDealer.dealerCode}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="p-1.5 text-[#94A3B8] hover:text-[#475569] hover:bg-[#F1F5F9] rounded-lg transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Details Content */}
            <div className="p-6 space-y-6 text-sm">
              {/* Status Banner */}
              <div className={`p-3.5 rounded-xl border flex items-center justify-between ${
                selectedDealer.isActive
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}>
                <div className="flex items-center gap-2 font-semibold text-xs">
                  <span className={`w-2 h-2 rounded-full ${selectedDealer.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                  Status: {selectedDealer.isActive ? 'Active Authorized Partner' : 'Inactive / Paused'}
                </div>
                <button
                  onClick={() => handleToggleStatus(selectedDealer)}
                  className="text-xs font-bold underline hover:opacity-80"
                >
                  Switch to {selectedDealer.isActive ? 'Inactive' : 'Active'}
                </button>
              </div>

              {/* Contact Information */}
              <div>
                <h4 className="text-xs font-bold text-[#64748B] uppercase tracking-wider mb-3">
                  Primary Contact
                </h4>
                <div className="grid grid-cols-2 gap-4 bg-[#FAFBFD] p-4 rounded-xl border border-[#E2E8F0]">
                  <div>
                    <div className="text-xs text-[#94A3B8]">Contact Person</div>
                    <div className="font-semibold text-[#0F172A] mt-0.5">{selectedDealer.contactPerson}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#94A3B8]">Mobile Number</div>
                    <a href={`tel:${selectedDealer.mobileNumber}`} className="font-mono font-semibold text-primary mt-0.5 block hover:underline">
                      {selectedDealer.mobileNumber}
                    </a>
                  </div>
                  <div className="col-span-2">
                    <div className="text-xs text-[#94A3B8]">Email Address</div>
                    <a href={`mailto:${selectedDealer.email}`} className="font-semibold text-primary mt-0.5 block hover:underline">
                      {selectedDealer.email}
                    </a>
                  </div>
                </div>
              </div>

              {/* Location & Address */}
              <div>
                <h4 className="text-xs font-bold text-[#64748B] uppercase tracking-wider mb-3">
                  Location & Address
                </h4>
                <div className="bg-[#FAFBFD] p-4 rounded-xl border border-[#E2E8F0] space-y-3">
                  <div>
                    <div className="text-xs text-[#94A3B8]">Street Address</div>
                    <div className="font-medium text-[#0F172A] mt-0.5">{selectedDealer.address}</div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0]">
                    <div>
                      <div className="text-xs text-[#94A3B8]">City</div>
                      <div className="font-semibold text-[#0F172A]">{selectedDealer.city}</div>
                    </div>
                    <div>
                      <div className="text-xs text-[#94A3B8]">State</div>
                      <div className="font-semibold text-[#0F172A]">{selectedDealer.state}</div>
                    </div>
                    <div>
                      <div className="text-xs text-[#94A3B8]">PIN Code</div>
                      <div className="font-mono font-semibold text-[#0F172A]">{selectedDealer.pinCode}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Audit Timestamps */}
              <div className="text-xs text-[#94A3B8] flex items-center justify-between border-t border-[#E2E8F0] pt-4">
                <span>Created: {selectedDealer.createdAt ? new Date(selectedDealer.createdAt).toLocaleDateString() : 'N/A'}</span>
                <span>Updated: {selectedDealer.updatedAt ? new Date(selectedDealer.updatedAt).toLocaleDateString() : 'N/A'}</span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-4 bg-[#FAFBFD] border-t border-[#E2E8F0] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setIsDetailsModalOpen(false);
                  handleOpenEdit(selectedDealer);
                }}
                className="px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC] font-semibold text-xs transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm">edit</span>
                Edit Dealer
              </button>
              <button
                type="button"
                onClick={() => setIsDetailsModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-primary text-white hover:bg-primary/95 font-semibold text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: Delete / Deactivate Confirmation ───────────────────────────── */}
      {isDeleteModalOpen && selectedDealer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-red-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="w-14 h-14 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4 border border-red-100">
                <span className="material-symbols-outlined text-28px">warning</span>
              </div>
              <h3 className="font-headline-md font-bold text-lg text-[#0F172A]">
                Remove Dealer?
              </h3>
              <p className="text-sm text-[#64748B] mt-2">
                Are you sure you want to remove <span className="font-bold text-[#0F172A]">{selectedDealer.name}</span> (<span className="font-mono font-semibold text-secondary">{selectedDealer.dealerCode}</span>)?
              </p>
              
              <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-left text-xs text-amber-800 flex items-start gap-2">
                <span className="material-symbols-outlined text-base shrink-0 mt-0.5">info</span>
                <span>
                  This dealer will be <strong>deactivated and soft-deleted</strong>. Historical inquiries and records linked to this partner will be preserved safely.
                </span>
              </div>

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  disabled={submitting}
                  className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-[#475569] hover:bg-[#FAFBFD] font-semibold text-sm transition-colors w-full"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={submitting}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm transition-colors w-full shadow-sm flex items-center justify-center gap-2"
                >
                  {submitting && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>}
                  {submitting ? 'Removing...' : 'Confirm Remove'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
