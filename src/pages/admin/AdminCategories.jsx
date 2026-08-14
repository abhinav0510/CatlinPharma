import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../utils/api';

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ id: null, name: '', slug: '', icon: '', headline: '', description: '' });
  const [message, setMessage] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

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

  const handleEdit = (category) => {
    setFormData({ ...category, icon: category.icon || '', headline: category.headline || '', description: category.description || '' });
    setIsEditing(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this category?")) return;
    try {
      await fetchApi(`/api/categories/${id}`, { method: 'DELETE' });
      loadCategories();
    } catch (err) {
      console.error(err);
    }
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
    try {
      const method = isEditing ? 'PUT' : 'POST';
      const url = isEditing ? `/api/categories/${formData.id}` : '/api/categories';
      
      const response = await fetchApi(url, {
        method,
        body: JSON.stringify({ name: formData.name, slug: formData.slug, icon: formData.icon, headline: formData.headline, description: formData.description })
      });

      if (response.ok) {
        setMessage('Category saved!');
        setFormData({ id: null, name: '', slug: '', icon: '', headline: '', description: '' });
        setIsEditing(false);
        loadCategories();
      } else {
        setMessage('Error saving category.');
      }
    } catch (err) {
      console.error(err);
    }
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="md:col-span-1">
        <div className="glass-panel bg-white p-6 rounded-2xl border border-outline-variant/30 shadow-sm">
          <h2 className="text-title-md font-bold text-primary mb-4">{isEditing ? 'Edit Category' : 'Add Category'}</h2>
          
          {message && <div className="p-3 mb-4 rounded bg-green-50 border border-green-200 text-green-700 text-sm">{message}</div>}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-1">Name</label>
              <input type="text" className="w-full px-4 py-2 border border-outline-variant rounded-lg outline-none focus:ring-2 focus:border-primary" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
            </div>
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-1">Slug (URL)</label>
              <input type="text" className="w-full px-4 py-2 border border-outline-variant rounded-lg outline-none focus:ring-2 focus:border-primary" value={formData.slug} onChange={(e) => setFormData({...formData, slug: e.target.value})} required placeholder="e.g. tablets" />
            </div>
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-1">Icon URL or Upload</label>
              <div className="flex gap-2">
                <input type="text" className="flex-1 px-4 py-2 border border-outline-variant rounded-lg outline-none focus:ring-2 focus:border-primary" value={formData.icon || ''} onChange={(e) => setFormData({...formData, icon: e.target.value})} placeholder="/uploads/..." />
                <label className="bg-surface-container text-on-surface px-4 py-2 rounded-lg cursor-pointer hover:bg-surface-container-highest transition-colors flex items-center justify-center">
                  <input type="file" className="hidden" accept="image/*" onChange={handleIconUpload} disabled={uploading} />
                  <span className="material-symbols-outlined text-sm mr-1">{uploading ? 'hourglass_empty' : 'upload'}</span>
                  {uploading ? '...' : 'Upload'}
                </label>
              </div>
              {formData.icon && (
                <div className="mt-2">
                  <img src={formData.icon} alt="Icon Preview" className="h-12 w-12 object-contain bg-surface-container-lowest rounded border border-outline-variant/30" />
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-1">Headline (e.g. Precision Oral Solids)</label>
              <input type="text" className="w-full px-4 py-2 border border-outline-variant rounded-lg outline-none focus:ring-2 focus:border-primary" value={formData.headline || ''} onChange={(e) => setFormData({...formData, headline: e.target.value})} placeholder="Hero Headline" />
            </div>
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-1">Description</label>
              <textarea className="w-full px-4 py-2 border border-outline-variant rounded-lg outline-none focus:ring-2 focus:border-primary" value={formData.description || ''} onChange={(e) => setFormData({...formData, description: e.target.value})} rows="3" placeholder="Category description..." />
            </div>
            <div className="flex gap-2 mt-6">
              <button type="submit" className="bg-primary text-white px-4 py-2 rounded-lg font-label-md hover:bg-primary/90 flex-1 transition-colors">{isEditing ? 'Update Category' : 'Add Category'}</button>
              {isEditing && (
                <button type="button" onClick={() => { setIsEditing(false); setFormData({id:null, name:'', slug:'', icon:'', headline:'', description:''}); }} className="bg-surface-container text-on-surface px-4 py-2 rounded-lg font-label-md hover:bg-surface-container-highest transition-colors">Cancel</button>
              )}
            </div>
          </form>
        </div>
      </div>
      
      <div className="md:col-span-2">
        <div className="glass-panel bg-white p-6 rounded-2xl border border-outline-variant/30 shadow-sm overflow-x-auto">
          <h2 className="text-title-md font-bold text-primary mb-4">Manage Categories</h2>
          <table className="w-full text-left border-collapse min-w-[400px]">
            <thead>
              <tr className="border-b border-outline-variant/30 text-on-surface-variant font-label-md text-sm">
                <th className="py-3 px-4 font-semibold w-16">Icon</th>
                <th className="py-3 px-4 font-semibold">Name</th>
                <th className="py-3 px-4 font-semibold">Slug</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id} className="border-b border-outline-variant/10 hover:bg-surface-container-lowest transition-colors group">
                  <td className="py-3 px-4">
                    {c.icon ? (
                      <img src={c.icon} alt={c.name} className="w-8 h-8 object-contain rounded" />
                    ) : (
                      <div className="w-8 h-8 bg-surface-container rounded flex items-center justify-center text-on-surface-variant text-xs">No</div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-medium">{c.name}</td>
                  <td className="py-3 px-4 text-on-surface-variant font-mono text-sm">{c.slug}</td>
                  <td className="py-3 px-4 text-right space-x-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => handleEdit(c)} className="text-secondary hover:text-secondary/80 font-label-md text-sm">Edit</button>
                    <button onClick={() => handleDelete(c.id)} className="text-red-500 hover:text-red-600 font-label-md text-sm">Delete</button>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-on-surface-variant">No categories found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminCategories;
