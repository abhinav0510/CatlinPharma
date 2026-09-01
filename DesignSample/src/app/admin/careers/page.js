"use client";

import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../../utils/api';

export default function AdminCareers() {
  const [jobs, setJobs] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    id: null,
    position: '',
    location: '',
    experience: '',
    salary: '',
    description: ''
  });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const loadJobs = async () => {
    try {
      const response = await fetchApi('/api/jobs');
      if (response.ok) {
        setJobs(await response.json());
      }
    } catch (err) {
      console.error('Failed to load jobs', err);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadJobs();
    });
  }, []);

  const handleEdit = (job) => {
    setFormData({
      id: job.id,
      position: job.position || '',
      location: job.location || '',
      experience: job.experience || '',
      salary: job.salary || '',
      description: job.description || ''
    });
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this job opening?")) return;
    try {
      const response = await fetchApi(`/api/jobs/${id}`, { method: 'DELETE' });
      if (response.ok) {
        loadJobs();
        setMessage('Job opening deleted successfully!');
      } else {
        const errorData = await response.json().catch(() => ({}));
        setMessage(errorData.error || 'Failed to delete job opening.');
      }
    } catch (err) {
      console.error(err);
      setMessage('Error deleting job opening.');
    }
    setTimeout(() => setMessage(''), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const method = isEditing ? 'PUT' : 'POST';
      const url = isEditing ? `/api/jobs/${formData.id}` : '/api/jobs';
      
      const response = await fetchApi(url, {
        method,
        body: JSON.stringify({
          position: formData.position,
          location: formData.location,
          experience: formData.experience,
          salary: formData.salary,
          description: formData.description
        })
      });

      if (response.ok) {
        setMessage(isEditing ? 'Job opening updated successfully!' : 'Job opening posted successfully!');
        setFormData({
          id: null,
          position: '',
          location: '',
          experience: '',
          salary: '',
          description: ''
        });
        setIsEditing(false);
        loadJobs();
      } else {
        const errorData = await response.json().catch(() => ({}));
        setMessage(errorData.error || 'Error saving job opening.');
      }
    } catch (err) {
      console.error(err);
      setMessage('Error saving job opening.');
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData({
      id: null,
      position: '',
      location: '',
      experience: '',
      salary: '',
      description: ''
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Side Form */}
      <div className="lg:col-span-1">
        <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm sticky top-6">
          <h2 className="text-lg font-bold text-primary mb-6 font-headline-md">
            {isEditing ? 'Edit Job Opening' : 'Post New Job'}
          </h2>
          
          {message && (
            <div className={`p-4 mb-6 rounded-xl border text-sm ${
              message.includes('successfully') 
                ? 'bg-green-50 border-green-200 text-green-700' 
                : 'bg-red-50 border-red-200 text-red-600'
            }`}>
              {message}
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Position / Title</label>
              <input 
                type="text" 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                value={formData.position} 
                onChange={(e) => setFormData({...formData, position: e.target.value})} 
                placeholder="e.g. Lead Research Scientist"
                required 
              />
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Location</label>
              <input 
                type="text" 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                value={formData.location} 
                onChange={(e) => setFormData({...formData, location: e.target.value})} 
                placeholder="e.g. Geneva, Switzerland (Hybrid)"
                required 
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Experience</label>
                <input 
                  type="text" 
                  className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                  value={formData.experience} 
                  onChange={(e) => setFormData({...formData, experience: e.target.value})} 
                  placeholder="e.g. 3-5 Years"
                  required 
                />
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Salary Range</label>
                <input 
                  type="text" 
                  className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                  value={formData.salary} 
                  onChange={(e) => setFormData({...formData, salary: e.target.value})} 
                  placeholder="e.g. Competitive"
                  required 
                />
              </div>
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Job Description</label>
              <textarea 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
                value={formData.description} 
                onChange={(e) => setFormData({...formData, description: e.target.value})} 
                rows="6" 
                placeholder="Detail role requirements, responsibilities, and benefits..."
                required 
              />
            </div>
            
            <div className="flex gap-2 pt-4">
              <button 
                type="submit" 
                disabled={loading}
                className="bg-primary hover:bg-primary/95 text-white px-5 py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 flex-grow shadow-sm"
              >
                {loading ? 'Saving...' : (isEditing ? 'Update Job' : 'Post Job')}
              </button>
              {isEditing && (
                <button 
                  type="button" 
                  onClick={handleCancel} 
                  className="bg-white border border-[#CBD5E1] text-[#475569] hover:bg-[#FAFBFD] px-4 py-3 rounded-xl font-semibold text-sm transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
      
      {/* Right List Panel */}
      <div className="lg:col-span-2">
        <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm">
          <h2 className="text-lg font-bold text-primary mb-6 flex items-center gap-2 font-headline-md">
            <span className="material-symbols-outlined text-lg">work</span>
            Manage Job Openings
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] text-xs font-semibold uppercase tracking-wider">
                  <th className="py-4 px-4">Position</th>
                  <th className="py-4 px-4">Location</th>
                  <th className="py-4 px-4">Experience</th>
                  <th className="py-4 px-4">Salary</th>
                  <th className="py-4 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id} className="border-b border-[#F1F5F9] hover:bg-[#FAFBFD] transition-colors group">
                    <td className="py-4 px-4">
                      <div className="font-bold text-primary text-sm">{job.position}</div>
                      <div className="text-xs text-[#64748B] line-clamp-1 max-w-[250px] font-medium mt-0.5">{job.description}</div>
                    </td>
                    <td className="py-4 px-4 text-[#475569] text-sm font-semibold">{job.location}</td>
                    <td className="py-4 px-4 text-[#475569] text-sm font-semibold">{job.experience}</td>
                    <td className="py-4 px-4 text-[#475569] text-sm font-mono font-semibold">{job.salary}</td>
                    <td className="py-4 px-4 text-right space-x-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEdit(job)} 
                        className="text-secondary hover:text-secondary/80 font-semibold text-sm transition-colors"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => handleDelete(job.id)} 
                        className="text-red-500 hover:text-red-600 font-semibold text-sm transition-colors"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {jobs.length === 0 && (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-[#64748B] font-medium">
                      No job openings found.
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
