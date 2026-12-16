"use client";

import React, { useState, useEffect } from 'react';
import { apiJson, fetchApi } from '../../../utils/api';

export default function AdminSocial() {
  const [activeTab, setActiveTab] = useState('create');
  
  // Create Post State
  const [baseCaption, setBaseCaption] = useState('');
  const [mediaUrls, setMediaUrls] = useState([]);
  const [platforms, setPlatforms] = useState({
    GOOGLE: { selected: true, customCaption: '' },
    INSTAGRAM: { selected: true, customCaption: '' },
    LINKEDIN: { selected: true, customCaption: '' }
  });
  const [scheduledTime, setScheduledTime] = useState('');
  const [mediaLibrary, setMediaLibrary] = useState([]);
  const [connections, setConnections] = useState({});
  const canPublish = Object.values(connections).some(Boolean);

  useEffect(() => {
    apiJson('/api/admin/social/platforms').then(setConnections).catch(() => {});
  }, []);
  const [showMediaModal, setShowMediaModal] = useState(false);

  // History State
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const res = await fetchApi('/api/admin/social/posts');
      if (res.ok) {
        setPosts(await res.json());
      }
    } catch (e) {
      console.error('Failed to load posts', e);
    }
    setLoading(false);
  };

  const loadMediaLibrary = async () => {
    try {
      const res = await fetchApi('/api/media');
      if (res.ok) {
        setMediaLibrary(await res.json());
      }
    } catch (e) {
      console.error('Failed to load media', e);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      if (activeTab === 'history') {
        loadPosts();
      } else {
        loadMediaLibrary();
      }
    });
  }, [activeTab]);

  const handlePlatformToggle = (platform) => {
    setPlatforms(prev => ({
      ...prev,
      [platform]: { ...prev[platform], selected: !prev[platform].selected }
    }));
  };

  const handlePlatformCaptionChange = (platform, value) => {
    setPlatforms(prev => ({
      ...prev,
      [platform]: { ...prev[platform], customCaption: value }
    }));
  };

  const selectMedia = (url) => {
    if (!mediaUrls.includes(url)) {
      setMediaUrls([...mediaUrls, url]);
    }
    setShowMediaModal(false);
  };

  const removeMedia = (url) => {
    setMediaUrls(mediaUrls.filter(u => u !== url));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const selectedPlatforms = Object.entries(platforms)
      .filter(([_, data]) => data.selected)
      .map(([platform, data]) => ({
        platform,
        platformCaption: data.customCaption || baseCaption
      }));

    if (selectedPlatforms.length === 0) {
      alert("Please select at least one platform");
      return;
    }

    const payload = {
      baseCaption,
      mediaUrls,
      scheduledTime: scheduledTime ? new Date(scheduledTime).toISOString() : null,
      platforms: selectedPlatforms
    };

    try {
      const newPost = await apiJson('/api/admin/social/posts', { method: 'POST', body: payload });
      if (canPublish && !scheduledTime) {
        await apiJson(`/api/admin/social/posts/${newPost.id}/publish`, { method: 'POST' });
      }
      setBaseCaption('');
      setMediaUrls([]);
      setScheduledTime('');
      setActiveTab('history');
    } catch (err) {
      alert(err.message);
    }
  };

  const retryPublish = async (id) => {
    try {
      await fetchApi(`/api/admin/social/posts/${id}/retry`, { method: 'POST' });
      loadPosts();
    } catch (err) {
      console.error(err);
      alert("Failed to retry");
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-primary font-headline-lg">Social Media Publishing</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-[#F1F5F9] rounded-2xl border border-[#E2E8F0] mb-8 w-fit select-none">
        <button
          className={`py-2.5 px-6 rounded-xl font-semibold text-sm transition-all ${
            activeTab === 'create' 
              ? 'bg-white text-primary shadow-sm border border-[#E2E8F0]' 
              : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
          onClick={() => setActiveTab('create')}
        >
          Create Post
        </button>
        <button
          className={`py-2.5 px-6 rounded-xl font-semibold text-sm transition-all ${
            activeTab === 'history' 
              ? 'bg-white text-primary shadow-sm border border-[#E2E8F0]' 
              : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
          onClick={() => setActiveTab('history')}
        >
          Post History
        </button>
      </div>

      {!canPublish && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 text-sm mb-6">
          No social network is connected, so nothing can be posted from here yet. You can prepare posts and save them as drafts.
          Publishing needs approved LinkedIn, Meta and Google developer apps for your company.
        </div>
      )}


      {activeTab === 'create' && (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="glass-panel p-6 md:p-8 bg-white rounded-2xl border border-[#E2E8F0] shadow-sm">
            <h2 className="text-base font-bold text-primary mb-6 font-headline-md">Base Content</h2>
            <textarea
              className="w-full px-4 py-3 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm"
              rows="4"
              placeholder="Write your main caption here..."
              value={baseCaption}
              onChange={(e) => setBaseCaption(e.target.value)}
              required
            />
            
            <div className="mt-6 border-t border-[#E2E8F0] pt-6">
              <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                <h3 className="text-sm font-bold text-[#334155]">Attachments / Media</h3>
                <button 
                  type="button" 
                  onClick={() => setShowMediaModal(true)} 
                  className="bg-[#EBF3F9] text-primary border border-primary/20 px-4 py-1.5 rounded-xl hover:bg-primary/10 transition-colors font-semibold text-xs select-none flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm font-bold">add_photo_alternate</span>
                  Add from Library
                </button>
              </div>
              
              {mediaUrls.length > 0 ? (
                <div className="flex gap-4 flex-wrap p-4 bg-[#FAFBFD] border border-[#CBD5E1] rounded-2xl">
                  {mediaUrls.map((url, idx) => (
                    <div key={idx} className="relative w-24 h-24 border border-[#E2E8F0] rounded-xl overflow-hidden bg-white p-1">
                      <img src={url} alt="Media" className="w-full h-full object-cover rounded-lg" />
                      <button 
                        type="button" 
                        onClick={() => removeMedia(url)} 
                        className="absolute top-1.5 right-1.5 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-bold shadow-md hover:bg-red-700 transition-colors"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center bg-[#FAFBFD] rounded-2xl border border-dashed border-[#CBD5E1] text-[#64748B] text-sm font-medium">
                  No images added yet. Click &quot;Add from Library&quot; to attach visual content to this social post.
                </div>
              )}
            </div>
          </div>

          <div className="glass-panel p-6 md:p-8 bg-white rounded-2xl border border-[#E2E8F0] shadow-sm">
            <h2 className="text-base font-bold text-primary mb-6 font-headline-md">Target Platforms</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Object.keys(platforms).map((plat) => (
                <div key={plat} className="border border-[#E2E8F0] rounded-2xl p-5 bg-[#FAFBFD] hover:shadow-sm transition-all">
                  <label className="flex items-center gap-2.5 font-bold text-[#334155] mb-4 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={platforms[plat].selected}
                      onChange={() => handlePlatformToggle(plat)}
                      className="w-4.5 h-4.5 accent-primary border-[#CBD5E1] rounded"
                    />
                    {plat}
                  </label>
                  {platforms[plat].selected && (
                    <textarea
                      className="w-full border border-[#CBD5E1] rounded-xl p-3 text-sm text-[#334155] focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors bg-white font-medium"
                      rows="3"
                      placeholder={`Custom ${plat} caption (optional)`}
                      value={platforms[plat].customCaption}
                      onChange={(e) => handlePlatformCaptionChange(plat, e.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {canPublish && <div className="glass-panel p-6 md:p-8 bg-white rounded-2xl border border-[#E2E8F0] shadow-sm">
             <h2 className="text-base font-bold text-primary mb-6 font-headline-md">Publishing Options</h2>
             <div>
                <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Schedule for later (Leave empty to publish now)</label>
                <input
                  type="datetime-local"
                  className="px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm font-semibold text-[#334155]"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                />
             </div>
          </div>}

          <button 
            type="submit" 
            className="bg-primary hover:bg-primary/95 text-white px-8 py-3.5 rounded-xl font-bold text-sm transition-colors shadow-md"
          >
            {!canPublish ? 'Save draft' : scheduledTime ? 'Schedule Post' : 'Publish Now'}
          </button>
        </form>
      )}

      {activeTab === 'history' && (
        <div className="glass-panel p-6 bg-white rounded-2xl shadow-sm border border-[#E2E8F0]">
          {loading ? (
            <p className="p-8 text-center text-[#64748B] font-semibold text-sm">Loading posts...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-175">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B] text-xs font-semibold uppercase tracking-wider">
                    <th className="py-4 px-6 w-16">ID</th>
                    <th className="py-4 px-6">Caption</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6">Platforms Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {posts.map(post => (
                    <tr key={post.id} className="border-b border-[#F1F5F9] hover:bg-[#FAFBFD] transition-colors group">
                      <td className="py-4 px-6 text-[#64748B] font-mono text-sm">#{post.id}</td>
                      <td className="py-4 px-6 max-w-xs truncate text-[#0F172A] font-bold" title={post.baseCaption}>{post.baseCaption}</td>
                      <td className="py-4 px-6">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          post.status === 'PUBLISHED' ? 'bg-green-50 text-green-700 border border-green-200' :
                          post.status === 'FAILED' ? 'bg-red-50 text-red-600 border border-red-200' :
                          'bg-yellow-50 text-yellow-700 border border-yellow-200'
                        }`}>
                          {post.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 space-y-1.5">
                        {post.platformStatuses?.map(ps => (
                          <div key={ps.id} className="text-xs font-semibold flex items-center gap-1.5">
                            <span className="text-[#334155]">{ps.platform}: </span>
                            <span className={ps.status === 'FAILED' ? 'text-red-500' : 'text-green-600'}>
                              {ps.status}
                            </span>
                            {ps.errorMessage && <span className="text-[10px] text-red-400 font-medium">({ps.errorMessage})</span>}
                          </div>
                        ))}
                      </td>
                      <td className="py-4 px-6 text-right">
                        {(post.status === 'FAILED' || post.status === 'PARTIALLY_PUBLISHED') && (
                          <button 
                            onClick={() => retryPublish(post.id)}
                            className="bg-[#EBF3F9] text-primary border border-primary/20 px-3.5 py-1.5 rounded-xl hover:bg-primary/10 transition-colors font-semibold text-xs shadow-sm select-none"
                          >
                            Retry Failed
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {posts.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-12 text-center text-[#64748B] font-medium">
                        No publishing history found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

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
            
            <div className="p-6 flex-1 overflow-y-auto bg-[#FAFBFD]">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {mediaLibrary.filter(m => m.fileType?.startsWith('image/')).map(m => (
                  <div 
                    key={m.id} 
                    onClick={() => selectMedia(m.fileUrl)} 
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
                {mediaLibrary.filter(m => m.fileType?.startsWith('image/')).length === 0 && (
                  <p className="col-span-full text-center py-12 text-[#64748B] font-medium">
                    No images found in media library. Upload images from the media panel first.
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
