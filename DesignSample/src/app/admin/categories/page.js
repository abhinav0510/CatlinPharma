"use client";

import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../../utils/api';

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ id: null, name: '', slug: '', icon: '', headline: '', description: '' });
  const [message, setMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadCategories = async () => {
    try {
      const response = await fetchApi('/api/categories');
      if (response.ok) {
        setCategories(await response.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadCategories();
    });
  }, []);

  const handleEdit = (category) => {
    setFormData({ ...category, icon: category.icon || '', headline: category.headline || '', description: category.description || '' });
    setIsEditing(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this category?")) return;
    try {
      const response = await fetchApi(`/api/categories/${id}`, { method: 'DELETE' });
      if (response.ok) {
        setMessage('Category deleted successfully!');
        loadCategories();
      } else {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 404) {
          setMessage('Category not found.');
        } else if (response.status === 409) {
          setMessage(errorData.error || 'Cannot delete category because products are associated with it.');
        } else {
          setMessage(errorData.error || errorData.message || 'Failed to delete category.');
        }
      }
    } catch (err) {
      console.error(err);
      setMessage('Failed to delete category.');
    }
    setTimeout(() => setMessage(''), 4000);
  };

  const handleIconUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const data = new FormData();
    data.append('file', file);

    try {
      const response = await fetchApi('/api/media/upload', {
        method: 'POST',
        body: data,
      });
      if (response.ok) {
        const result = await response.json();
        setFormData({ ...formData, icon: result.fileUrl });
      } else {
        alert('Failed to upload icon');
      }
    } catch (err) {
      console.error('Failed to upload', err);
      alert('Failed to upload icon');
    }
    setUploading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const method = isEditing ? 'PUT' : 'POST';
      const url = isEditing ? `/api/categories/${formData.id}` : '/api/categories';
      
      const response = await fetchApi(url, {
        method,
        body: JSON.stringify({ name: formData.name, slug: formData.slug, icon: formData.icon, headline: formData.headline, description: formData.description })
      });

      if (response.ok) {
        setMessage('Category saved successfully!');
        setFormData({ id: null, name: '', slug: '', icon: '', headline: '', description: '' });
        setIsEditing(false);
        loadCategories();
      } else {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 404) {
          setMessage('Category not found.');
        } else {
          setMessage(errorData.error || errorData.message || 'Error saving category.');
        }
      }
    } catch (err) {
      console.error(err);
      setMessage('Error saving category.');
    } finally {
      setSubmitting(false);
    }
    setTimeout(() => setMessage(''), 4000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Category Editor Panel */}
      <div className="lg:col-span-1">
        <div className="glass-panel bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-sm">
          <h2 className="text-lg font-bold text-primary mb-6 font-headline-md">{isEditing ? 'Edit Category' : 'Add New Category'}</h2>
          
          {message && (
            <div className={`p-4 mb-4 rounded-xl text-sm border ${
              message.includes('successfully') 
                ? 'bg-green-50 border-green-200 text-green-700' 
                : 'bg-red-50 border-red-200 text-red-600'
            }`}>
              {message}
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Category Name</label>
              <input 
                type="text" 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                value={formData.name} 
                onChange={(e) => {
                  const val = e.target.value;
                  const autoSlug = val.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                  setFormData(prev => ({
                    ...prev,
                    name: val,
                    slug: (!prev.slug || prev.slug === 'dcedc' || prev.slug === prev.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) ? autoSlug : prev.slug
                  }));
                }} 
                required 
                placeholder="e.g. Tablets"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Slug (URL identifier)</label>
              <input 
                type="text" 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm font-mono" 
                value={formData.slug} 
                onChange={(e) => setFormData({...formData, slug: e.target.value})} 
                required 
                placeholder="e.g. tablets" 
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Icon Link / Upload</label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  className="flex-1 px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                  value={formData.icon || ''} 
                  onChange={(e) => setFormData({...formData, icon: e.target.value})} 
                  placeholder="/uploads/..." 
                />
                <label className="bg-[#EBF3F9] text-primary px-4 py-2.5 rounded-xl cursor-pointer hover:bg-primary/10 transition-colors flex items-center justify-center font-semibold text-xs shrink-0 select-none border border-primary/20">
                  <input type="file" className="hidden" accept="image/*" onChange={handleIconUpload} disabled={uploading} />
                  <span className="material-symbols-outlined text-sm mr-1">{uploading ? 'hourglass_empty' : 'upload'}</span>
                  {uploading ? '...' : 'Upload'}
                </label>
              </div>
              {formData.icon && (
                <div className="mt-3 flex items-center gap-3 p-2 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl w-fit">
                  <img src={formData.icon} alt="Icon Preview" className="h-10 w-10 object-contain" />
                  <span className="text-xs text-[#64748B] font-mono max-w-[150px] truncate">{formData.icon}</span>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Hero Headline</label>
              <input 
                type="text" 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                value={formData.headline || ''} 
                onChange={(e) => setFormData({...formData, headline: e.target.value})} 
                placeholder="e.g. Precision Oral Solids" 
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Description</label>
              <textarea 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                value={formData.description || ''} 
                onChange={(e) => setFormData({...formData, description: e.target.value})} 
                rows="3" 
                placeholder="Category description text..." 
              />
            </div>
            <div className="flex gap-2 mt-6">
              <button 
                type="submit" 
                disabled={submitting}
                className="bg-primary hover:bg-primary/95 text-white px-4 py-3 rounded-xl font-semibold text-sm flex-1 transition-colors shadow-sm disabled:opacity-50"
              >
                {submitting ? 'Saving...' : (isEditing ? 'Update Category' : 'Add Category')}
              </button>
              {isEditing && (
                <button 
                  type="button" 
                  onClick={() => { setIsEditing(false); setFormData({id:null, name:'', slug:'', icon:'', headline:'', description:''}); }} 
                  className="bg-white border border-[#CBD5E1] text-[#475569] hover:bg-[#FAFBFD] px-4 py-3 rounded-xl font-semibold text-sm transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
      
      {/* Category List Grid */}
      <div className="lg:col-span-2">
        <div className="glass-panel bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <h2 className="text-lg font-bold text-primary mb-6 font-headline-md">Manage Categories</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4 w-20">Icon</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Slug</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id} className="border-b border-[#F1F5F9] hover:bg-[#FAFBFD] transition-colors group">
                    <td className="py-3 px-4">
                      {c.icon ? (
                        <div className="w-10 h-10 bg-[#FAFBFD] border border-[#CBD5E1] rounded-lg p-1.5 flex items-center justify-center">
                          <img src={c.icon} alt={c.name} className="w-full h-full object-contain" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 bg-[#F1F5F9] border border-dashed border-[#CBD5E1] rounded-lg flex items-center justify-center text-xs text-[#64748B] font-semibold">
                          None
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#0F172A]">{c.name}</td>
                    <td className="py-3 px-4 text-[#64748B] font-mono text-sm">{c.slug}</td>
                    <td className="py-3 px-4 text-right space-x-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEdit(c)} 
                        className="text-secondary hover:text-secondary/80 font-semibold text-sm transition-colors"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => handleDelete(c.id)} 
                        className="text-red-500 hover:text-red-600 font-semibold text-sm transition-colors"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {categories.length === 0 && (
                  <tr>
                    <td colSpan="4" className="py-12 text-center text-[#64748B] font-medium">
                      No categories found. Add your first category using the form.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
