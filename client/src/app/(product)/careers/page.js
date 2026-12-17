"use client";

import React, { useState, useEffect } from 'react';
import PageHero from '../../../components/site/PageHero';
import { fetchApi, submitInquiry } from '../../../utils/api';
import Render from '../../../components/three/Render';
import ConsentCheckbox from '../../../components/site/ConsentCheckbox';

const Careers = () => {
  const [loading, setLoading] = useState(false);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [role, setRole] = useState('');
  const [availablePositions, setAvailablePositions] = useState([]);

  useEffect(() => {
    const loadJobs = async () => {
      try {
        const response = await fetchApi('/api/jobs');
        if (response.ok) {
          const data = await response.json();
          setAvailablePositions(Array.isArray(data) ? data : []);
        } else {
          setAvailablePositions([]);
        }
      } catch (err) {
        console.error('Failed to load jobs', err);
        setAvailablePositions([]);
      } finally {
        setJobsLoading(false);
      }
    };
    loadJobs();
  }, []);

  const handleGeneralApplication = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    
    const formData = new FormData(e.target);
    const payload = {
      type: 'CAREERS',
      subject: role ? `Job application: ${role}` : 'General Job Application',
      name: formData.get('name') || '',
      email: formData.get('email') || '',
      phone: formData.get('phone') || '',
      additionalInfo: formData.get('linkedin') ? `LinkedIn: ${formData.get('linkedin')}` : '',
      message: formData.get('message') || '',
      consent: formData.get('consent') === 'on'
    };

    const form = e.target;
    const result = await submitInquiry(payload);
    if (result.ok) {
      setMessage('Your application has been submitted successfully!');
      form.reset();
      setRole('');
    } else {
      setMessage(result.error);
    }
    setLoading(false);
  };

  const handleApplyRole = (roleTitle) => {
    setRole(roleTitle);
    document.getElementById('application-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main>
      <PageHero title="Work with us" hanging render="careers" text="In the laboratory, in production, in the field and in the office. Look through the open positions or send us your details for later.">
        <a href="#application-form" className="btn">Apply now</a>
      </PageHero>
      <div className="max-w-7xl mx-auto px-5 md:px-10 py-16 md:py-24 grid lg:grid-cols-[1.1fr_1fr] gap-14 items-start">
        <section>
          <h2 className="title text-4xl text-ink">Open positions</h2>
          {jobsLoading ? <p className="mt-6 text-muted">Loading...</p> : availablePositions.length === 0 ? (
            <div className="mt-8 flex items-center gap-6">
              <Render name="clipboard" className="w-32 shrink-0" />
              <p className="text-lg text-muted leading-relaxed">No position is open at the moment. Send us your details with the form, and we will think of you when one opens.</p>
            </div>
          ) : (
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {availablePositions.map((job) => (
                <li key={job.id} className="py-7 flex flex-wrap gap-5 items-start justify-between">
                  <div className="min-w-0 max-w-md">
                    <h3 className="title-sm text-2xl text-ink">{job.position}</h3>
                    <p className="print text-muted mt-1">{[job.location, job.experience, job.salary].filter(Boolean).join(', ')}</p>
                    <p className="mt-3 text-muted leading-relaxed whitespace-pre-line">{job.description}</p>
                  </div>
                  <button type="button" onClick={() => handleApplyRole(job.position)} className="btn-quiet">Apply</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form id="application-form" onSubmit={handleGeneralApplication} className="board scroll-mt-24 p-6 md:p-10 space-y-5">
          <div>
            <h2 className="title-sm text-2xl text-ink">{role || 'Your application'}</h2>
            <p className="mt-1 text-muted">{role ? <>For this position. <button type="button" className="underline" onClick={() => setRole('')}>Apply without a position</button></> : 'Without a certain position.'}</p>
          </div>
          {message && <p role="status" className={`p-4 rounded-xl text-sm font-semibold ${message.includes('successfully') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>{message}</p>}
          <label className="block font-semibold" htmlFor="name">Full name<input id="name" name="name" required maxLength={200} autoComplete="name" className="field mt-2 font-normal" /></label>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block font-semibold" htmlFor="email">E-mail<input id="email" name="email" type="email" required maxLength={200} autoComplete="email" className="field mt-2 font-normal" /></label>
            <label className="block font-semibold" htmlFor="phone">Phone<input id="phone" name="phone" type="tel" required maxLength={30} autoComplete="tel" className="field mt-2 font-normal" /></label>
          </div>
          <label className="block font-semibold" htmlFor="linkedin">LinkedIn profile (optional)<input id="linkedin" name="linkedin" type="url" placeholder="https://linkedin.com/in/yourprofile" className="field mt-2 font-normal" /></label>
          <label className="block font-semibold" htmlFor="message">About you<textarea id="message" name="message" rows={4} maxLength={3000} className="field mt-2 font-normal" /></label>
          <ConsentCheckbox />
          <button type="submit" disabled={loading} className="btn w-full">{loading ? 'Sending...' : 'Send application'}</button>
        </form>
      </div>
    </main>
  );
};

export default Careers;
