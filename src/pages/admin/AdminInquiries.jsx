import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../utils/api';

const AdminInquiries = () => {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL'); // ALL, CAREERS, CONTACT
  const [selectedInquiry, setSelectedInquiry] = useState(null);

  useEffect(() => {
    loadInquiries();
  }, []);

  const loadInquiries = async () => {
    try {
      const response = await fetchApi('/api/inquiries');
      if (response.ok) {
        const data = await response.json();
        setInquiries(data);
      }
    } catch (err) {
      console.error('Failed to load inquiries', err);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      const response = await fetchApi(`/api/inquiries/${id}/read`, { method: 'PUT' });
      if (response.ok) {
        setInquiries(inquiries.map(i => i.id === id ? { ...i, read: true } : i));
        if (selectedInquiry && selectedInquiry.id === id) {
          setSelectedInquiry({ ...selectedInquiry, read: true });
        }
      }
    } catch (err) {
      console.error('Failed to mark as read', err);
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
        }
      } catch (err) {
        console.error('Failed to delete inquiry', err);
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
    <div className="flex flex-col h-full bg-surface">
      <div className="flex justify-between items-center p-6 border-b border-outline-variant/30">
        <h1 className="text-headline-lg font-headline-lg text-primary">Inquiries</h1>
        <div className="flex gap-2 bg-surface-container p-1 rounded-lg">
          <button 
            onClick={() => setFilter('ALL')} 
            className={`px-4 py-2 rounded-md font-label-md transition-colors ${filter === 'ALL' ? 'bg-primary text-white' : 'text-on-surface-variant hover:bg-white/50'}`}
          >
            All
          </button>
          <button 
            onClick={() => setFilter('CAREERS')} 
            className={`px-4 py-2 rounded-md font-label-md transition-colors ${filter === 'CAREERS' ? 'bg-primary text-white' : 'text-on-surface-variant hover:bg-white/50'}`}
          >
            Careers
          </button>
          <button 
            onClick={() => setFilter('CONTACT')} 
            className={`px-4 py-2 rounded-md font-label-md transition-colors ${filter === 'CONTACT' ? 'bg-primary text-white' : 'text-on-surface-variant hover:bg-white/50'}`}
          >
            Contact
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* List View */}
        <div className="w-1/3 border-r border-outline-variant/30 bg-surface-container-lowest overflow-y-auto">
          {loading ? (
            <div className="p-6 text-center text-on-surface-variant">Loading...</div>
          ) : filteredInquiries.length === 0 ? (
            <div className="p-6 text-center text-on-surface-variant">No inquiries found.</div>
          ) : (
            filteredInquiries.map(inquiry => (
              <div 
                key={inquiry.id} 
                onClick={() => handleRowClick(inquiry)}
                className={`p-4 border-b border-outline-variant/30 cursor-pointer transition-colors ${selectedInquiry?.id === inquiry.id ? 'bg-primary/10 border-primary/30' : 'hover:bg-surface-container-low'}`}
              >
                <div className="flex justify-between items-start mb-1">
                  <h3 className={`font-title-md text-title-md ${!inquiry.read ? 'font-bold text-primary' : 'text-on-surface'}`}>{inquiry.name}</h3>
                  <span className="text-xs text-on-surface-variant">
                    {new Date(inquiry.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-sm text-on-surface-variant truncate pr-4">{inquiry.subject}</p>
                  {!inquiry.read && (
                    <span className="w-2 h-2 rounded-full bg-secondary flex-shrink-0"></span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Detail View */}
        <div className="w-2/3 bg-white p-6 overflow-y-auto">
          {selectedInquiry ? (
            <div className="max-w-2xl">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h2 className="text-headline-md font-headline-md text-primary">{selectedInquiry.subject}</h2>
                    <span className="bg-surface-container-high text-xs px-2 py-1 rounded text-on-surface-variant">
                      {selectedInquiry.type}
                    </span>
                  </div>
                  <p className="text-sm text-on-surface-variant">
                    Received on {new Date(selectedInquiry.createdAt).toLocaleString()}
                  </p>
                </div>
                <button 
                  onClick={() => deleteInquiry(selectedInquiry.id)}
                  className="text-error hover:bg-error/10 p-2 rounded-full transition-colors"
                  title="Delete"
                >
                  <span className="material-symbols-outlined">delete</span>
                </button>
              </div>

              <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/30 mb-6 grid grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-label-md text-on-surface-variant mb-1">From</span>
                  <p className="font-body-md text-on-surface">{selectedInquiry.name}</p>
                </div>
                <div>
                  <span className="block text-xs font-label-md text-on-surface-variant mb-1">Email</span>
                  <a href={`mailto:${selectedInquiry.email}`} className="font-body-md text-primary hover:underline">{selectedInquiry.email}</a>
                </div>
                <div>
                  <span className="block text-xs font-label-md text-on-surface-variant mb-1">Phone</span>
                  <p className="font-body-md text-on-surface">{selectedInquiry.phone}</p>
                </div>
                {selectedInquiry.additionalInfo && (
                  <div className="col-span-2">
                    <span className="block text-xs font-label-md text-on-surface-variant mb-1">Additional Info</span>
                    <p className="font-body-md text-on-surface">{selectedInquiry.additionalInfo}</p>
                  </div>
                )}
              </div>

              <div>
                <span className="block text-sm font-label-md text-on-surface-variant mb-3">Message</span>
                <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/30 whitespace-pre-wrap font-body-md text-on-surface leading-relaxed">
                  {selectedInquiry.message}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-on-surface-variant">
              <span className="material-symbols-outlined text-6xl mb-4 opacity-20">mail</span>
              <p className="font-body-lg">Select an inquiry to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminInquiries;
