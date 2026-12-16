"use client";

import React, { useState, useEffect } from 'react';
import { apiJson, fetchApi } from '../../../utils/api';
import { BLOG_CATEGORIES } from '../../../utils/content';
import RichTextEditor from '../../../components/admin/RichTextEditor';

export default function AdminBlogs() {
  const [blogs, setBlogs] = useState([]);
  const [media, setMedia] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isEditing, setIsEditing] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [message, setMessage] = useState('');
  
  const initialForm = {
    id: null,
    title: '',
    slug: '',
    imageUrl: '',
    imageLink: '',
    shortDescription: '',
    content: '',
    category: '',
    isActive: true
  };
  
  const [formData, setFormData] = useState(initialForm);

  const loadBlogs = async () => {
    try {
      const res = await fetchApi('/api/blogs/admin');
      if (res.ok) setBlogs(await res.json());
    } catch (e) { console.error(e); }
  };

  const loadMedia = async () => {
    try {
      const res = await fetchApi('/api/media');
      if (res.ok) setMedia(await res.json());
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadBlogs();
      loadMedia();
    });
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  };

  const handleRichEditorChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.shortDescription || !formData.content) {
      alert("Please fill in the title, short description, and rich content.");
      return;
    }
    
    const method = isEditing ? 'PUT' : 'POST';
    const url = isEditing ? `/api/blogs/${formData.id}` : '/api/blogs';
    
    try {
      const response = await fetchApi(url, {
        method,
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        setMessage('Blog post saved successfully!');
        setFormData(initialForm);
        setIsEditing(false);
        loadBlogs();
      } else {
        const errorData = await response.json().catch(() => ({}));
        setMessage(errorData.error || 'Failed to save blog post.');
      }
    } catch (e) {
      console.error(e);
      setMessage('Error connecting to server.');
    }
    setTimeout(() => setMessage(''), 3000);
  };

  const handleEdit = (blog) => {
    setFormData(blog);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this blog post?")) return;
    try {
      await apiJson(`/api/blogs/${id}`, { method: 'DELETE' });
      loadBlogs();
    } catch (e) { setMessage(e.message); }
  };

  const selectImage = (url) => {
    setFormData({ ...formData, imageUrl: url });
    setShowMediaModal(false);
  };

  const filteredBlogs = blogs.filter(b => 
    b.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    b.shortDescription.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-primary mb-8 font-headline-lg">Manage Blogs</h1>
      
      {message && (
        <div className={`p-4 mb-6 rounded-xl border text-sm ${
          message.includes('successfully') 
            ? 'bg-green-50 border-green-200 text-green-700' 
            : 'bg-red-50 border-red-200 text-red-600'
        }`}>
          {message}
        </div>
      )}

      {/* Editor Panel */}
      <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm mb-8">
        <h2 className="text-lg font-bold text-primary mb-6 font-headline-md">
          {isEditing ? 'Edit Blog Post' : 'Add New Blog Post'}
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Blog Title</label>
              <input 
                type="text" 
                name="title" 
                value={formData.title} 
                onChange={handleChange} 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                placeholder="e.g. Navigating Regulatory Standards in Modern Pharma" 
                required 
              />
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">URL Slug (Optional)</label>
              <input 
                type="text" 
                name="slug" 
                value={formData.slug} 
                onChange={handleChange} 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm font-mono" 
                placeholder="e.g. molecular-precision-pharma" 
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Category</label>
              <select name="category" value={formData.category || ''} onChange={handleChange} className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm">
                <option value="">No category</option>
                {BLOG_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Status</label>
              <label className="flex items-center gap-2.5 cursor-pointer mt-3 group">
                <input 
                  type="checkbox" 
                  name="isActive" 
                  checked={formData.isActive} 
                  onChange={handleChange} 
                  className="w-4.5 h-4.5 accent-primary text-white border-[#CBD5E1] rounded" 
                />
                <span className="text-sm font-semibold text-[#334155] group-hover:text-primary transition-colors">
                  Published (Visible to public)
                </span>
              </label>
            </div>
            
            {/* Cover image picker */}
            <div className="md:col-span-2 flex flex-col md:flex-row gap-4 items-end">
              <div className="grow w-full">
                <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Cover Photo</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    name="imageUrl" 
                    value={formData.imageUrl || ''} 
                    onChange={handleChange} 
                    className="flex-1 px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm font-mono" 
                    placeholder="/uploads/..." 
                    readOnly 
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowMediaModal(true)} 
                    className="bg-[#EBF3F9] text-primary border border-primary/20 px-5 py-2.5 rounded-xl hover:bg-primary/10 transition-colors font-semibold text-xs shrink-0 select-none"
                  >
                    Browse Media
                  </button>
                </div>
              </div>
              {formData.imageUrl && (
                <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#E2E8F0] bg-white flex items-center justify-center shrink-0">
                  <img src={`${formData.imageUrl}`} alt="Preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            {/* Embedded Link */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Link Embedded on Cover Photo (URL)</label>
              <input 
                type="text" 
                name="imageLink" 
                value={formData.imageLink || ''} 
                onChange={handleChange} 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                placeholder="e.g. https://example.com/learn-more (Optional click-through link for cover photo)" 
              />
            </div>

            {/* Short Description */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Short Description</label>
              <textarea 
                name="shortDescription" 
                value={formData.shortDescription || ''} 
                onChange={handleChange} 
                rows="2" 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                placeholder="A brief overview summarizing the blog post content..." 
                required
              />
            </div>
            
            {/* Rich Editor */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Blog Content (Rich Text)</label>
              <RichTextEditor 
                value={formData.content} 
                onChange={handleRichEditorChange} 
                placeholder="Write your blog content here... Use formatting tools to construct a premium post." 
                name="content"
              />
            </div>
          </div>
          
          <div className="flex gap-3 pt-6 border-t border-[#E2E8F0]">
            <button 
              type="submit" 
              className="bg-primary hover:bg-primary/95 text-white px-8 py-3 rounded-xl font-semibold text-sm transition-colors shadow-sm"
            >
              {isEditing ? 'Update Post' : 'Publish Post'}
            </button>
            {isEditing && (
              <button 
                type="button" 
                onClick={() => { setIsEditing(false); setFormData(initialForm); }} 
                className="bg-white border border-[#CBD5E1] text-[#475569] hover:bg-[#FAFBFD] px-6 py-3 rounded-xl font-semibold text-sm transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Blogs List */}
      <div className="glass-panel bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-sm">
        <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
          <h2 className="text-lg font-bold text-primary font-headline-md">Existing Blog Posts</h2>
          <div className="w-full md:w-72 relative">
            <input 
              type="text" 
              placeholder="Search blogs..." 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
              className="w-full pl-10 pr-4 py-2 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary transition-colors text-sm" 
            />
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#64748B] text-sm">search</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-175">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] text-xs font-semibold uppercase tracking-wider">
                <th className="py-4 px-6 w-24">Image</th>
                <th className="py-4 px-6">Title</th>
                <th className="py-4 px-6">Slug</th>
                <th className="py-4 px-6 text-center">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBlogs.map(b => (
                <tr key={b.id} className="border-b border-[#F1F5F9] hover:bg-[#FAFBFD] transition-colors group">
                  <td className="py-3 px-6">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#CBD5E1] p-1 flex items-center justify-center">
                      {b.imageUrl ? (
                        <img src={`${b.imageUrl}`} className="w-full h-full object-cover rounded-lg" alt="" />
                      ) : (
                        <span className="material-symbols-outlined text-[#64748B]">article</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-6 font-bold text-[#0F172A] max-w-[280px] truncate" title={b.title}>
                    {b.title}
                  </td>
                  <td className="py-3 px-6 text-[#64748B] text-xs font-mono truncate max-w-[180px]" title={b.slug}>
                    {b.slug}
                  </td>
                  <td className="py-3 px-6 text-center">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      b.isActive 
                        ? 'bg-green-50 text-green-700 border border-green-200' 
                        : 'bg-red-50 text-red-600 border border-red-200'
                    }`}>
                      {b.isActive ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="py-3 px-6 text-right space-x-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => handleEdit(b)} 
                      className="text-secondary hover:text-secondary/80 font-semibold text-sm transition-colors"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => handleDelete(b.id)} 
                      className="text-red-500 hover:text-red-600 font-semibold text-sm transition-colors"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {filteredBlogs.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-[#64748B] font-medium">
                    No blog posts found. Write your first post above!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Media Selection Modal */}
      {showMediaModal && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-[#E2E8F0]">
            <div className="p-5 border-b border-[#E2E8F0] flex justify-between items-center bg-[#FAFBFD]">
              <h2 className="text-lg font-bold text-[#0F172A]">Select Image from Media Library</h2>
              <button 
                onClick={() => setShowMediaModal(false)} 
                className="text-[#64748B] hover:text-[#0F172A] p-1.5 rounded-full hover:bg-[#F1F5F9] transition-colors"
              >
                <span className="material-symbols-outlined block text-xl">close</span>
              </button>
            </div>
            
            <div className="p-4 border-b border-[#E2E8F0] bg-white">
              <label className="bg-primary hover:bg-primary/95 text-white px-5 py-2.5 rounded-xl cursor-pointer transition-colors inline-flex items-center gap-2 font-semibold text-xs shadow-sm">
                <span className="material-symbols-outlined text-sm">upload</span>
                Upload New Image
                <input 
                  type="file" 
                  multiple={false} 
                  accept="image/*" 
                  className="hidden" 
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setMessage('');
                    const formData = new FormData();
                    formData.append('file', file);
                    try {
                      const response = await fetchApi('/api/media/upload', {
                        method: 'POST',
                        body: formData,
                      });
                      if (response.ok) {
                        loadMedia(); // refresh list
                      } else {
                        const errorData = await response.json().catch(() => ({}));
                        setMessage(errorData.error || errorData.message || 'Failed to upload image.');
                      }
                    } catch (err) {
                      console.error('Upload failed', err);
                      setMessage('Error connecting to server during upload.');
                    }
                  }} 
                />
              </label>
            </div>
            
            <div className="p-6 flex-1 overflow-y-auto bg-[#FAFBFD]">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {media.filter(m => m.fileType.startsWith('image/')).map(m => (
                  <div 
                    key={m.id} 
                    onClick={() => selectImage(m.fileUrl)} 
                    className="cursor-pointer border border-[#E2E8F0] hover:border-primary rounded-xl overflow-hidden group relative bg-white shadow-sm transition-all"
                  >
                    <div className="h-32 bg-[#FAFBFD] flex items-center justify-center p-2">
                      <img src={`${m.fileUrl}`} className="w-full h-full object-cover rounded-lg" />
                    </div>
                    <div className="absolute inset-0 bg-[#0F172A]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="bg-white text-primary px-4 py-1.5 rounded-xl font-bold text-xs shadow-sm">
                        Select
                      </span>
                    </div>
                  </div>
                ))}
                {media.length === 0 && (
                  <p className="col-span-full text-center py-12 text-[#64748B] font-medium">
                    No images found in media library. Upload a file to begin.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
