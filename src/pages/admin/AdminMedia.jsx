import React, { useState, useEffect, useRef } from 'react';
import { fetchApi } from '../../utils/api';

const AdminMedia = () => {
  const [media, setMedia] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadMedia();
  }, []);

  const loadMedia = async () => {
    try {
      const response = await fetchApi('/api/media');
      if (response.ok) {
        const data = await response.json();
        setMedia(data);
      }
    } catch (err) {
      console.error('Failed to load media', err);
    }
  };

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    for (let i = 0; i < files.length; i++) {
      const formData = new FormData();
      formData.append('file', files[i]);

      try {
        await fetchApi('/api/media/upload', {
          method: 'POST',
          body: formData,
        });
      } catch (err) {
        console.error('Failed to upload', err);
      }
    }
    setUploading(false);
    loadMedia();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this file?')) return;
    
    try {
      const response = await fetchApi(`/api/media/${id}`, { method: 'DELETE' });
      if (response.ok) {
        loadMedia();
      }
    } catch (err) {
      console.error('Failed to delete', err);
    }
  };

  const copyToClipboard = (url) => {
    const fullUrl = `${window.location.origin}${url}`;
    navigator.clipboard.writeText(fullUrl);
    alert('URL copied to clipboard!');
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-headline-lg font-headline-lg text-primary">Media Library</h1>
        <div>
          <input 
            type="file" 
            multiple 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
          />
          <button 
            onClick={() => fileInputRef.current.click()}
            disabled={uploading}
            className="bg-primary text-white px-6 py-2 rounded-lg font-label-md flex items-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined">{uploading ? 'hourglass_empty' : 'upload'}</span>
            {uploading ? 'Uploading...' : 'Upload Files'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
        {media.map((item) => (
          <div key={item.id} className="glass-panel bg-white rounded-2xl overflow-hidden border border-outline-variant/30 shadow-sm group">
            <div className="h-40 bg-surface-container-lowest flex items-center justify-center relative">
              {item.fileType.startsWith('image/') ? (
                <img src={`${item.fileUrl}`} alt={item.fileName} className="w-full h-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-5xl text-on-surface-variant">description</span>
              )}
              
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button onClick={() => copyToClipboard(item.fileUrl)} className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-primary hover:bg-surface-container" title="Copy URL">
                  <span className="material-symbols-outlined text-sm">link</span>
                </button>
                <button onClick={() => handleDelete(item.id)} className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600" title="Delete">
                  <span className="material-symbols-outlined text-sm">delete</span>
                </button>
              </div>
            </div>
            <div className="p-3">
              <p className="text-sm font-label-md text-on-surface truncate" title={item.fileName}>{item.fileName}</p>
              <p className="text-xs text-on-surface-variant mt-1">{(item.fileSize / 1024).toFixed(1)} KB</p>
            </div>
          </div>
        ))}
        {media.length === 0 && (
          <div className="col-span-full py-20 text-center text-on-surface-variant bg-surface-container-lowest rounded-2xl border-2 border-dashed border-outline-variant/30">
            <span className="material-symbols-outlined text-5xl mb-2">image_not_supported</span>
            <p className="font-body-lg">No media files found.</p>
            <p className="text-sm mt-1">Upload images or documents to see them here.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminMedia;
