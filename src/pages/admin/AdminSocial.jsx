import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../utils/api';

const AdminSocial = () => {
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
  const [showMediaModal, setShowMediaModal] = useState(false);

  // History State
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'history') {
      loadPosts();
    } else {
      loadMediaLibrary();
    }
  }, [activeTab]);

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
      const res = await fetchApi('/api/admin/social/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        const newPost = await res.json();
        // If not scheduled, trigger publish automatically for now, or the backend could do it.
        // According to our backend, it's just created as DRAFT or SCHEDULED. 
        // We need to call /publish for immediate publishing if no scheduled time is set.
        if (!scheduledTime) {
          await fetchApi(`/api/admin/social/posts/${newPost.id}/publish`, { method: 'POST' });
        }
        
        alert("Post submitted successfully!");
        setBaseCaption('');
        setMediaUrls([]);
        setScheduledTime('');
        setActiveTab('history');
      }
    } catch (err) {
      console.error(err);
      alert("Failed to submit post");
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
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-headline-lg font-headline-lg text-primary">Social Media Publishing</h1>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-outline-variant/30 mb-6">
        <button
          className={`py-2 px-6 font-label-lg ${activeTab === 'create' ? 'border-b-2 border-primary text-primary' : 'text-on-surface-variant'}`}
          onClick={() => setActiveTab('create')}
        >
          Create Post
        </button>
        <button
          className={`py-2 px-6 font-label-lg ${activeTab === 'history' ? 'border-b-2 border-primary text-primary' : 'text-on-surface-variant'}`}
          onClick={() => setActiveTab('history')}
        >
          Post History
        </button>
      </div>

      {activeTab === 'create' && (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="glass-panel p-6 bg-white rounded-2xl shadow-sm border border-outline-variant/30">
            <h2 className="text-title-md font-bold mb-4">Base Content</h2>
            <textarea
              className="w-full border border-outline-variant rounded-lg p-3 focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              rows="4"
              placeholder="Write your main caption here..."
              value={baseCaption}
              onChange={(e) => setBaseCaption(e.target.value)}
              required
            />
            
            <div className="mt-4">
              <div className="flex items-center gap-4 mb-3">
                <h3 className="font-label-lg">Media</h3>
                <button type="button" onClick={() => setShowMediaModal(true)} className="text-sm bg-surface-container px-3 py-1 rounded-md text-primary hover:bg-surface-container-high transition">
                  + Add from Library
                </button>
              </div>
              {mediaUrls.length > 0 && (
                <div className="flex gap-4 flex-wrap">
                  {mediaUrls.map((url, idx) => (
                    <div key={idx} className="relative w-24 h-24 border rounded overflow-hidden">
                      <img src={url} alt="Media" className="w-full h-full object-cover" />
                      <button type="button" onClick={() => removeMedia(url)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        X
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="glass-panel p-6 bg-white rounded-2xl shadow-sm border border-outline-variant/30">
            <h2 className="text-title-md font-bold mb-4">Target Platforms</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Object.keys(platforms).map((plat) => (
                <div key={plat} className="border border-outline-variant rounded-lg p-4">
                  <label className="flex items-center gap-2 font-label-lg mb-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={platforms[plat].selected}
                      onChange={() => handlePlatformToggle(plat)}
                      className="w-5 h-5 accent-primary"
                    />
                    {plat}
                  </label>
                  {platforms[plat].selected && (
                    <textarea
                      className="w-full border border-outline-variant rounded p-2 text-sm text-on-surface focus:border-primary outline-none"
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

          <div className="glass-panel p-6 bg-white rounded-2xl shadow-sm border border-outline-variant/30">
             <h2 className="text-title-md font-bold mb-4">Publishing Options</h2>
             <div className="flex items-center gap-4">
                <div>
                  <label className="block text-sm mb-1 text-on-surface-variant">Schedule for later (Leave empty to publish now)</label>
                  <input
                    type="datetime-local"
                    className="border border-outline-variant rounded p-2 focus:border-primary outline-none"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                  />
                </div>
             </div>
          </div>

          <button type="submit" className="bg-primary text-white px-8 py-3 rounded-lg font-bold shadow-md hover:bg-primary/90 transition-colors">
            {scheduledTime ? 'Schedule Post' : 'Publish Now'}
          </button>
        </form>
      )}

      {activeTab === 'history' && (
        <div className="glass-panel p-6 bg-white rounded-2xl shadow-sm border border-outline-variant/30">
          {loading ? (
            <p>Loading posts...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-outline-variant/50">
                    <th className="py-3 px-4 font-label-lg">ID</th>
                    <th className="py-3 px-4 font-label-lg">Caption</th>
                    <th className="py-3 px-4 font-label-lg">Status</th>
                    <th className="py-3 px-4 font-label-lg">Platforms</th>
                    <th className="py-3 px-4 font-label-lg">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {posts.map(post => (
                    <tr key={post.id} className="border-b border-outline-variant/30">
                      <td className="py-3 px-4">{post.id}</td>
                      <td className="py-3 px-4 max-w-xs truncate">{post.baseCaption}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${
                          post.status === 'PUBLISHED' ? 'bg-green-100 text-green-800' :
                          post.status === 'FAILED' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {post.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {post.platformStatuses?.map(ps => (
                          <div key={ps.id} className="text-sm mb-1">
                            <span className="font-semibold">{ps.platform}: </span>
                            <span className={ps.status === 'FAILED' ? 'text-red-500' : 'text-green-600'}>
                              {ps.status}
                            </span>
                            {ps.errorMessage && <span className="block text-xs text-red-400">{ps.errorMessage}</span>}
                          </div>
                        ))}
                      </td>
                      <td className="py-3 px-4">
                        {(post.status === 'FAILED' || post.status === 'PARTIALLY_PUBLISHED') && (
                          <button 
                            onClick={() => retryPublish(post.id)}
                            className="bg-secondary text-white px-3 py-1 rounded text-sm hover:bg-secondary/90 transition"
                          >
                            Retry Failed
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {posts.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-on-surface-variant">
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[80vh] flex flex-col">
            <div className="p-4 border-b flex justify-between items-center">
              <h2 className="font-bold text-lg">Select Media</h2>
              <button onClick={() => setShowMediaModal(false)} className="text-xl">&times;</button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-3 md:grid-cols-5 gap-4">
              {mediaLibrary.filter(m => m.fileType?.startsWith('image/')).map(m => (
                <div 
                  key={m.id} 
                  className="relative cursor-pointer border-2 border-transparent hover:border-primary rounded overflow-hidden h-24"
                  onClick={() => selectMedia(m.fileUrl)}
                >
                  <img src={m.fileUrl} alt={m.fileName} className="w-full h-full object-cover" />
                </div>
              ))}
              {mediaLibrary.filter(m => m.fileType?.startsWith('image/')).length === 0 && (
                <p className="col-span-full text-center py-8">No images found in library.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSocial;
