"use client";

import React, { useState, useEffect, useRef } from 'react';
import { apiJson, fetchApi } from '../../../utils/api';

export default function AdminMedia() {
  const [media, setMedia] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef(null);

  const loadMedia = async () => {
    try {
      const response = await fetchApi('/api/media');
      if (response.ok) {
        const data = await response.json();
        setMedia(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load media', err);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadMedia();
    });
  }, []);

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setErrorMessage('');
    let hasError = false;

    for (let i = 0; i < files.length; i++) {
      const formData = new FormData();
      formData.append('file', files[i]);

      try {
        const response = await fetchApi('/api/media/upload', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          hasError = true;
          const errorData = await response.json().catch(() => ({}));
          setErrorMessage(errorData.error || errorData.message || 'Upload failed due to an invalid file or server restriction.');
          break;
        }
      } catch (err) {
        console.error('Failed to upload', err);
        setErrorMessage('Error connecting to server during upload.');
        hasError = true;
        break;
      }
    }

    if (e.target) e.target.value = '';
    setUploading(false);
    loadMedia();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this file?')) return;
    
    try {
      await apiJson(`/api/media/${id}`, { method: 'DELETE' });
      setErrorMessage('');
      loadMedia();
    } catch (err) {
      setErrorMessage(err.message); // e.g. "still used by product ..."
    }
  };

  const copyToClipboard = (url) => {
    const fullUrl = `${window.location.origin}${url}`;
    navigator.clipboard.writeText(fullUrl);
    alert('URL copied to clipboard!');
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-primary font-headline-lg">Media Library</h1>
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
            className="bg-primary text-white border border-primary/20 px-6 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 hover:bg-primary/95 transition-colors disabled:opacity-50 shadow-sm"
          >
            <span className="material-symbols-outlined text-sm">{uploading ? 'hourglass_empty' : 'upload'}</span>
            {uploading ? 'Uploading...' : 'Upload Files'}
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 mb-6 rounded-xl border border-red-200 bg-red-50 text-red-600 text-sm font-semibold">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
        {media.map((item) => (
          <div key={item.id} className="glass-panel bg-white rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm group hover:shadow-md transition-all">
            <div className="h-40 bg-[#FAFBFD] flex items-center justify-center relative p-2">
              {item.fileType?.startsWith('image/') ? (
                <img src={`${item.fileUrl}`} alt={item.fileName} className="w-full h-full object-contain rounded-lg" />
              ) : (
                <span className="material-symbols-outlined text-5xl text-[#64748B]">description</span>
              )}
              
              <div className="absolute inset-0 bg-[#0F172A]/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-xs">
                <button 
                  onClick={() => copyToClipboard(item.fileUrl)} 
                  className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-primary hover:bg-primary/10 transition-colors shadow" 
                  title="Copy URL"
                >
                  <span className="material-symbols-outlined text-lg">link</span>
                </button>
                <button 
                  onClick={() => handleDelete(item.id)} 
                  className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center text-white hover:bg-red-700 transition-colors shadow" 
                  title="Delete"
                >
                  <span className="material-symbols-outlined text-lg">delete</span>
                </button>
              </div>
            </div>
            <div className="p-4 border-t border-[#F1F5F9]">
              <p className="text-sm font-bold text-[#0F172A] truncate" title={item.fileName}>{item.fileName}</p>
              <p className="text-xs font-semibold text-[#64748B] mt-1">{item.fileSize ? (item.fileSize / 1024).toFixed(1) : '0'} KB</p>
            </div>
          </div>
        ))}
        {media.length === 0 && (
          <div className="col-span-full py-20 text-center text-[#64748B] bg-[#FAFBFD] rounded-2xl border-2 border-dashed border-[#CBD5E1]">
            <span className="material-symbols-outlined text-5xl mb-2 text-[#94A3B8]">image_not_supported</span>
            <p className="font-semibold text-lg text-[#334155]">No media files found.</p>
            <p className="text-sm mt-1 text-[#64748B]">Upload images or documents to see them here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
