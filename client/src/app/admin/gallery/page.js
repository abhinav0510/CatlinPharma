"use client";

import React, { useState, useEffect } from 'react';
import { apiJson, fetchApi } from '../../../utils/api';
import { GALLERY_CATEGORIES } from '../../../utils/content';
import RichTextEditor from '../../../components/admin/RichTextEditor';

export default function AdminGallery() {
  const [posts, setPosts] = useState([]);
  const [media, setMedia] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isEditing, setIsEditing] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [message, setMessage] = useState('');

  const initialForm = {
    id: null,
    title: '',
    description: '',
    imageUrls: [],
    category: '',
    isActive: true
  };

  const [formData, setFormData] = useState(initialForm);

  const loadPosts = async () => {
    try {
      const res = await fetchApi('/api/gallery/admin');
      if (res.ok) {
        const rawPosts = await res.json();
        const processed = rawPosts.map(p => ({
          ...p,
          imageUrls: p.imageUrls ? p.imageUrls.split(',').filter(u => u.trim() !== '') : []
        }));
        setPosts(processed);
      }
    } catch (e) {
      console.error('Failed to load gallery posts', e);
    }
  };

  const loadMedia = async () => {
    try {
      const res = await fetchApi('/api/media');
      if (res.ok) setMedia(await res.json());
    } catch (e) {
      console.error('Failed to load media library', e);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadPosts();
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

  const addImageToPost = (url) => {
    if (formData.imageUrls.length >= 10) {
      alert("Maximum of 10 images allowed per gallery post.");
      return;
    }
    setFormData(prev => ({
      ...prev,
      imageUrls: [...prev.imageUrls, url]
    }));
    setShowMediaModal(false);
  };

  const removeImageAt = (indexToRemove) => {
    setFormData(prev => ({
      ...prev,
      imageUrls: prev.imageUrls.filter((_, idx) => idx !== indexToRemove)
    }));
  };

  const moveImage = (index, direction) => {
    const newUrls = [...formData.imageUrls];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newUrls.length) return;
    
    const temp = newUrls[index];
    newUrls[index] = newUrls[targetIndex];
    newUrls[targetIndex] = temp;
    
    setFormData(prev => ({
      ...prev,
      imageUrls: newUrls
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.description) {
      alert("Please fill in the heading title and description.");
      return;
    }
    if (formData.imageUrls.length === 0) {
      alert("Please select at least 1 image for the gallery post.");
      return;
    }

    const payload = {
      ...formData,
      imageUrls: formData.imageUrls.join(',')
    };

    const method = isEditing ? 'PUT' : 'POST';
    const url = isEditing ? `/api/gallery/${formData.id}` : '/api/gallery';

    try {
      const response = await fetchApi(url, {
        method,
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        setMessage('Gallery post saved successfully!');
        setFormData(initialForm);
        setIsEditing(false);
        loadPosts();
      } else {
        let errorMsg = 'Failed to save gallery post.';
        try {
          const errorData = await response.json();
          if (errorData && errorData.error) {
            errorMsg = errorData.error;
          }
        } catch (_) {}
        setMessage(errorMsg);
      }
    } catch (e) {
      console.error(e);
      setMessage('Error connecting to server.');
    }
    setTimeout(() => setMessage(''), 3000);
  };

  const handleEdit = (post) => {
    setFormData(post);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this gallery post?")) return;
    try {
      await apiJson(`/api/gallery/${id}`, { method: 'DELETE' });
      loadPosts();
    } catch (e) { setMessage(e.message);
    }
  };

  const filteredPosts = posts.filter(p =>
    p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-primary mb-8 font-headline-lg">Manage Gallery</h1>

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
          {isEditing ? 'Edit Gallery Post' : 'Create New Gallery Post'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Gallery Post Heading</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm"
                placeholder="e.g. State-of-the-Art Formulation Lab"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Category</label>
              <select name="category" value={formData.category || ''} onChange={handleChange} className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm">
                <option value="">No category</option>
                {GALLERY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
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
                  Visible on site gallery
                </span>
              </label>
            </div>

            {/* Slider list */}
            <div className="md:col-span-2">
              <div className="flex justify-between items-center mb-3">
                <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider">Images List ({formData.imageUrls.length} / 10 max)</label>
                <button
                  type="button"
                  onClick={() => setShowMediaModal(true)}
                  disabled={formData.imageUrls.length >= 10}
                  className="bg-[#EBF3F9] text-primary border border-primary/20 px-4 py-1.5 rounded-xl hover:bg-primary/10 transition-colors font-semibold text-xs flex items-center gap-1.5 disabled:opacity-50 select-none"
                >
                  <span className="material-symbols-outlined text-sm">add_photo_alternate</span>
                  Add Image
                </button>
              </div>

              {formData.imageUrls.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 p-4 bg-[#FAFBFD] rounded-2xl border border-[#CBD5E1]">
                  {formData.imageUrls.map((url, idx) => (
                    <div key={idx} className="relative group rounded-xl overflow-hidden border border-[#E2E8F0] bg-white shadow-sm flex flex-col h-36 transition-all hover:shadow">
                      <div className="grow overflow-hidden bg-[#FAFBFD] flex items-center justify-center p-2">
                        <img src={`${url}`} className="w-full h-full object-contain rounded-lg" alt="" />
                      </div>
                      
                      {/* Ordering controls */}
                      <div className="p-1 bg-[#FAFBFD] border-t border-[#E2E8F0] flex justify-between items-center text-xs">
                        <span className="text-[#64748B] font-bold ml-1">#{idx + 1}</span>
                        <div className="flex gap-0.5">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 hover:bg-[#F1F5F9] rounded disabled:opacity-30 text-[#475569]"
                            title="Move Left"
                          >
                            <span className="material-symbols-outlined text-sm block">chevron_left</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 1)}
                            disabled={idx === formData.imageUrls.length - 1}
                            className="p-1 hover:bg-[#F1F5F9] rounded disabled:opacity-30 text-[#475569]"
                            title="Move Right"
                          >
                            <span className="material-symbols-outlined text-sm block">chevron_right</span>
                          </button>
                        </div>
                      </div>

                      {/* Floating Delete */}
                      <button
                        type="button"
                        onClick={() => removeImageAt(idx)}
                        className="absolute top-1.5 right-1.5 bg-red-600/90 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700 shadow-md"
                        title="Remove Image"
                      >
                        <span className="material-symbols-outlined text-xs block font-bold">close</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-10 text-center bg-[#FAFBFD] rounded-2xl border border-dashed border-[#CBD5E1] text-[#64748B] text-sm font-medium">
                  No images added yet. Click &quot;Add Image&quot; to select up to 10 photos from the Media Library.
                </div>
              )}
            </div>

            {/* Description */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Description (Rich Text)</label>
              <RichTextEditor
                value={formData.description}
                onChange={handleRichEditorChange}
                placeholder="Write a description for this gallery post. Use formatting options for presentation styling."
                name="description"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-6 border-t border-[#E2E8F0]">
            <button
              type="submit"
              className="bg-primary hover:bg-primary/95 text-white px-8 py-3 rounded-xl font-semibold text-sm transition-colors shadow-sm"
            >
              {isEditing ? 'Update Post' : 'Create Post'}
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

      {/* Gallery List */}
      <div className="glass-panel bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-sm">
        <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
          <h2 className="text-lg font-bold text-primary font-headline-md">Existing Gallery Posts</h2>
          <div className="w-full md:w-72 relative">
            <input
              type="text"
              placeholder="Search posts..."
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
                <th className="py-4 px-6 w-28">Preview</th>
                <th className="py-4 px-6">Heading Title</th>
                <th className="py-4 px-6">Image Count</th>
                <th className="py-4 px-6 text-center">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPosts.map(p => (
                <tr key={p.id} className="border-b border-[#F1F5F9] hover:bg-[#FAFBFD] transition-colors group">
                  <td className="py-3 px-6">
                    <div className="w-16 h-12 rounded-xl overflow-hidden bg-white border border-[#CBD5E1] p-1 flex items-center justify-center">
                      {p.imageUrls && p.imageUrls.length > 0 ? (
                        <img src={`${p.imageUrls[0]}`} className="w-full h-full object-cover rounded-lg" alt="" />
                      ) : (
                        <span className="material-symbols-outlined text-[#64748B]">photo_library</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-6 font-bold text-[#0F172A] max-w-[280px] truncate" title={p.title}>
                    {p.title}
                  </td>
                  <td className="py-3 px-6 text-[#475569] font-semibold text-sm">
                    {p.imageUrls.length} / 10 images
                  </td>
                  <td className="py-3 px-6 text-center">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      p.isActive 
                        ? 'bg-green-50 text-green-700 border border-green-200' 
                        : 'bg-red-50 text-red-600 border border-red-200'
                    }`}>
                      {p.isActive ? 'Visible' : 'Hidden'}
                    </span>
                  </td>
                  <td className="py-3 px-6 text-right space-x-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => handleEdit(p)} 
                      className="text-secondary hover:text-secondary/80 font-semibold text-sm transition-colors"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => handleDelete(p.id)} 
                      className="text-red-500 hover:text-red-600 font-semibold text-sm transition-colors"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {filteredPosts.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-[#64748B] font-medium">
                    No gallery posts found. Create your first post above!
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
                    onClick={() => addImageToPost(m.fileUrl)} 
                    className="cursor-pointer border border-[#E2E8F0] hover:border-primary rounded-xl overflow-hidden group relative bg-white shadow-sm transition-all"
                  >
                    <div className="h-32 bg-[#FAFBFD] flex items-center justify-center p-2">
                      <img src={`${m.fileUrl}`} className="w-full h-full object-contain rounded-lg" />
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
