import React, { useState } from 'react';
import { fetchApi } from '../utils/api';

const Careers = () => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Mock data for available positions. To add or remove a position, just edit this array.
  const availablePositions = [
    {
      id: 1,
      title: 'Clinical Trial Manager',
      department: 'Clinical Research',
      location: 'Geneva, Switzerland (Hybrid)',
      type: 'Full-time'
    },
    {
      id: 2,
      title: 'Quality Assurance Specialist',
      department: 'Manufacturing',
      location: 'Mumbai, India',
      type: 'Full-time'
    },
    {
      id: 3,
      title: 'Regulatory Affairs Associate',
      department: 'Compliance',
      location: 'Remote',
      type: 'Contract'
    }
  ];

  const handleGeneralApplication = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    
    const formData = new FormData(e.target);
    const payload = {
      type: 'CAREERS',
      subject: 'General Job Application',
      name: formData.get('name') || '',
      email: formData.get('email') || '',
      phone: formData.get('phone') || '',
      additionalInfo: formData.get('linkedin') ? `LinkedIn: ${formData.get('linkedin')}` : '',
      message: formData.get('message') || ''
    };

    try {
      const response = await fetchApi('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        setMessage('Your application has been submitted successfully!');
        e.target.reset();
      } else {
        setMessage('Failed to submit application. Please try again.');
      }
    } catch (err) {
      setMessage('Network error. Please try again later.');
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(''), 5000);
    }
  };

  const handleApplyRole = (roleTitle) => {
    // Scroll to the general application form and pre-fill the message with the role title
    const form = document.querySelector('form');
    if (form) {
      const messageField = form.querySelector('#message');
      if (messageField) {
        messageField.value = `I am applying for the ${roleTitle} position...`;
      }
      form.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <main className="flex-grow pt-[100px] pb-xl px-margin-mobile md:px-margin-desktop max-w-[1440px] mx-auto w-full">
      {/* Header */}
      <div className="mb-xl text-center md:text-left mt-lg">
        <div className="inline-flex items-center justify-center bg-surface-container-low text-on-surface-variant px-4 py-1 rounded-full mb-4 border border-outline-variant/30">
          <span className="material-symbols-outlined text-sm mr-2">work</span>
          <span className="font-label-md text-label-md uppercase tracking-widest">Careers</span>
        </div>
        <h1 className="font-display-lg-mobile md:font-display-lg text-display-lg-mobile md:text-display-lg text-primary mb-4">Join Our Mission</h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant max-w-3xl">We are always looking for passionate individuals dedicated to improving global health. Explore our open positions or send us your resume for future opportunities.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-xl mt-12">
        {/* Open Positions Section */}
        <div>
          <h2 className="font-headline-lg text-headline-lg text-primary mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary">cases</span>
            Open Positions
          </h2>
          
          {availablePositions.length > 0 ? (
            <div className="space-y-4">
              {availablePositions.map((job) => (
                <div key={job.id} className="glass-panel p-6 rounded-2xl border border-outline-variant/30 hover:border-secondary/50 transition-colors shadow-sm bg-white/50 backdrop-blur-md">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div>
                      <h3 className="font-headline-md text-headline-md text-primary mb-1">{job.title}</h3>
                      <div className="flex flex-wrap gap-2 mb-2 mt-2">
                        <span className="bg-surface-container-high text-on-surface-variant text-xs px-3 py-1 rounded-full">{job.department}</span>
                        <span className="bg-surface-container-high text-on-surface-variant text-xs px-3 py-1 rounded-full">{job.location}</span>
                        <span className="bg-surface-container-high text-on-surface-variant text-xs px-3 py-1 rounded-full">{job.type}</span>
                      </div>
                    </div>
                    <button onClick={() => handleApplyRole(job.title)} className="px-6 py-2 bg-secondary text-on-secondary rounded-lg font-label-md hover:bg-secondary/90 transition-colors whitespace-nowrap h-fit">
                      Apply Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-surface-container-lowest rounded-2xl border border-outline-variant/30 border-dashed">
              <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-2">work_off</span>
              <p className="font-body-md text-on-surface-variant">There are currently no specific open positions. However, we are always looking for great talent. Please use the general application form.</p>
            </div>
          )}
        </div>

        {/* General Application Form */}
        <div className="glass-panel p-lg rounded-2xl bg-white/50 backdrop-blur-md border border-outline-variant/30 shadow-sm h-fit sticky top-[100px]">
          <h2 className="font-headline-lg text-headline-lg text-primary mb-2">General Application</h2>
          <p className="font-body-md text-body-md text-on-surface-variant mb-6">Don't see a role that fits? Submit your details and we'll keep you in mind for future openings.</p>
          
          {message && (
            <div className={`p-4 rounded-lg mb-6 ${message.includes('successfully') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
              {message}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleGeneralApplication}>
            <div>
              <label className="block font-label-md text-on-surface-variant mb-1" htmlFor="name">Full Name</label>
              <input className="w-full bg-surface border border-outline-variant rounded-lg p-sm focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors" id="name" name="name" type="text" required />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-label-md text-on-surface-variant mb-1" htmlFor="email">Email</label>
                <input className="w-full bg-surface border border-outline-variant rounded-lg p-sm focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors" id="email" name="email" type="email" required />
              </div>
              <div>
                <label className="block font-label-md text-on-surface-variant mb-1" htmlFor="phone">Phone</label>
                <input className="w-full bg-surface border border-outline-variant rounded-lg p-sm focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors" id="phone" name="phone" type="tel" required />
              </div>
            </div>

            <div>
              <label className="block font-label-md text-on-surface-variant mb-1" htmlFor="linkedin">LinkedIn Profile URL (Optional)</label>
              <input className="w-full bg-surface border border-outline-variant rounded-lg p-sm focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors" id="linkedin" name="linkedin" type="url" placeholder="https://linkedin.com/in/..." />
            </div>

            <div>
              <label className="block font-label-md text-on-surface-variant mb-1" htmlFor="message">Cover Letter / Message</label>
              <textarea className="w-full bg-surface border border-outline-variant rounded-lg p-sm focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors" id="message" name="message" rows="4" placeholder="Tell us why you'd be a great fit..."></textarea>
            </div>

            <button type="submit" disabled={loading} className="w-full px-6 py-3 bg-primary text-on-primary rounded-lg font-label-md hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 mt-4 disabled:opacity-50">
              <span className="material-symbols-outlined">send</span>
              {loading ? 'Submitting...' : 'Submit Application'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
};

export default Careers;
