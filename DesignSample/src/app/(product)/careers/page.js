"use client";

import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../../utils/api';

const Careers = () => {
  const [loading, setLoading] = useState(false);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [message, setMessage] = useState('');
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
        const errorData = await response.json().catch(() => ({}));
        setMessage(errorData.error || 'Failed to submit application. Please try again.');
      }
    } catch (err) {
      setMessage('Network error. Please try again later.');
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(''), 5000);
    }
  };

  const handleApplyRole = (roleTitle) => {
    const form = document.querySelector('form');
    if (form) {
      const messageField = form.querySelector('#message');
      if (messageField) {
        messageField.value = `I am applying for the "${roleTitle}" position.\n\n[Please write your details here]`;
      }
      form.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between">
      {/* ── HERO BANNER SECTION ── */}
      <section className="relative overflow-hidden bg-linear-to-r from-[#EEF4FF] via-[#F4F8FF] to-[#E6F0FF] pt-28 pb-14 border-b border-blue-100/60">
        {/* Right side laboratory scientist image with soft gradient mask */}
        <div className="absolute right-0 top-0 bottom-0 w-1/2 hidden md:block pointer-events-none overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-r from-[#EEF4FF] via-[#EEF4FF]/70 to-transparent z-10" />
          <img
            src="/images/careers_hero_lab.png"
            alt="Catlin Pharmaceutical Scientists"
            className="w-full h-full object-cover object-center opacity-90"
          />
        </div>

        <div className="max-w-[1320px] mx-auto px-4 md:px-8 relative z-20">
          {/* Pill Badge */}
          <div className="inline-flex items-center gap-2 bg-white/90 backdrop-blur-md border border-blue-200/80 text-[#1A60F6] px-3.5 py-1 rounded-full text-xs font-black shadow-2xs mb-5">
            <span className="material-symbols-outlined text-sm">work</span>
            <span className="uppercase tracking-widest text-[11px]">CAREERS</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl md:text-5xl font-black text-[#0F172A] tracking-tight leading-[1.15] mb-4">
            Build a Healthier Future <br />
            With Us
          </h1>

          {/* Subtitle Accent */}
          <div className="mb-3">
            <span className="text-sm font-extrabold text-[#1A60F6] relative pb-1">
              Join Our Mission
              <span className="absolute bottom-0 left-0 w-full h-[2px] bg-[#1A60F6] rounded-full" />
            </span>
          </div>

          {/* Paragraph */}
          <p className="text-xs md:text-sm text-[#64748B] w-full max-w-[520px] leading-relaxed font-medium">
            We are always looking for passionate individuals dedicated to improving global health. Explore our open positions or send us your resume for future opportunities.
          </p>
        </div>
      </section>

      {/* ── MAIN CONTENT: 2-COLUMN SECTION ── */}
      <main className="max-w-[1320px] mx-auto px-4 md:px-8 py-10 w-full flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* ── LEFT COLUMN: OPEN POSITIONS ── */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-gray-100 shadow-xl shadow-gray-200/40 p-6 md:p-8 flex flex-col justify-between min-h-[520px]">
            <div>
              {/* Header */}
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-full bg-[#EBF2FF] flex items-center justify-center text-[#1A60F6] shrink-0">
                  <span className="material-symbols-outlined text-xl font-bold">work</span>
                </div>
                <div>
                  <h2 className="text-xl font-black text-[#0F172A] tracking-tight">Open Positions</h2>
                  <div className="w-8 h-[3px] bg-[#1A60F6] rounded-full mt-1" />
                </div>
              </div>

              {/* Dynamic Job List or Empty State */}
              {jobsLoading ? (
                <div className="space-y-4">
                  {[1, 2].map((n) => (
                    <div key={n} className="p-6 rounded-2xl border border-gray-100 bg-gray-50/50 animate-pulse h-[130px]" />
                  ))}
                </div>
              ) : availablePositions.length > 0 ? (
                <div className="space-y-4">
                  {availablePositions.map((job) => (
                    <div key={job.id} className="bg-[#FAFDFB] p-5 rounded-2xl border border-blue-100/80 hover:border-blue-300 transition-all shadow-2xs hover:shadow-md">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex-1">
                          <h3 className="text-base font-extrabold text-[#0F172A]">{job.position}</h3>
                          <div className="flex flex-wrap gap-2 my-2">
                            <span className="bg-[#EBF2FF] text-[#1A60F6] text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                              <span className="material-symbols-outlined text-xs">location_on</span>
                              {job.location}
                            </span>
                            <span className="bg-[#EBF2FF] text-[#1A60F6] text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                              <span className="material-symbols-outlined text-xs">work_history</span>
                              {job.experience}
                            </span>
                            <span className="bg-[#EBF2FF] text-[#1A60F6] text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                              <span className="material-symbols-outlined text-xs">payments</span>
                              {job.salary}
                            </span>
                          </div>
                          <p className="text-xs text-[#64748B] leading-relaxed line-clamp-2">
                            {job.description}
                          </p>
                        </div>
                        <button
                          onClick={() => handleApplyRole(job.position)}
                          className="bg-[#1A60F6] hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm shrink-0"
                        >
                          Apply Now
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Empty State Box matching design */
                <div className="bg-[#FAFDFB]/60 rounded-2xl border border-dashed border-blue-200 p-8 text-center flex flex-col items-center justify-center my-4">
                  <div className="w-14 h-14 rounded-full bg-[#EBF2FF] flex items-center justify-center text-[#1A60F6] mb-3 shadow-2xs">
                    <span className="material-symbols-outlined text-2xl">chair</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#0F172A] mb-1.5">No Open Positions at the Moment</h3>
                  <p className="text-xs text-[#64748B] w-full max-w-[360px] text-center leading-relaxed">
                    There are currently no specific open positions. However, we are always looking for great talent. Please use the general application form.
                  </p>
                </div>
              )}
            </div>

            {/* Bottom Callout Box ("Can't find the right role?") */}
            <div className="mt-6 bg-[#F4F8FF] border border-blue-100/80 rounded-2xl p-4.5 flex items-center justify-between relative overflow-hidden">
              <div className="flex items-center gap-3.5 z-10">
                <div className="w-10 h-10 rounded-xl bg-white border border-blue-200/80 text-[#1A60F6] flex items-center justify-center shadow-2xs shrink-0">
                  <span className="material-symbols-outlined text-lg">mail</span>
                </div>
                <div>
                  <h4 className="text-xs font-black text-[#0F172A]">Can&apos;t find the right role?</h4>
                  <p className="text-[11px] text-[#64748B] font-medium mt-0.5">
                    Send us your details and we&apos;ll keep you in mind for future openings.
                  </p>
                </div>
              </div>

              {/* Dashed paper plane graphic matching image design */}
              <div className="hidden sm:flex items-center gap-2 z-10 shrink-0 opacity-80">
                <svg className="w-14 h-6 text-blue-300 stroke-current" fill="none" viewBox="0 0 50 20">
                  <path strokeDasharray="3 3" strokeWidth="1.5" d="M 2 15 Q 25 2 48 10" />
                </svg>
                <span className="material-symbols-outlined text-xl text-[#1A60F6] transform rotate-12">send</span>
              </div>
            </div>

          </div>

          {/* ── RIGHT COLUMN: GENERAL APPLICATION FORM ── */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-gray-100 shadow-xl shadow-gray-200/40 p-6 md:p-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-[#EBF2FF] flex items-center justify-center text-[#1A60F6] shrink-0">
                <span className="material-symbols-outlined text-xl font-bold">person</span>
              </div>
              <h2 className="text-xl font-black text-[#0F172A] tracking-tight">General Application</h2>
            </div>
            <p className="text-xs text-[#64748B] mb-6 font-medium">
              Don&apos;t see a role that fits? Submit your details and we&apos;ll keep you in mind for future openings.
            </p>

            {/* Submission Feedback Alert */}
            {message && (
              <div className={`p-4 rounded-2xl mb-6 text-xs font-semibold ${message.includes('successfully') ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
                {message}
              </div>
            )}

            <form className="space-y-4" onSubmit={handleGeneralApplication}>
              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1.5" htmlFor="name">Full Name</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-lg pointer-events-none">person</span>
                  <input
                    className="w-full bg-[#F8FAFC] border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-xs font-medium text-[#0F172A] placeholder-gray-400 focus:bg-white focus:border-[#1A60F6] focus:ring-2 focus:ring-[#1A60F6]/20 outline-none transition-all"
                    id="name"
                    name="name"
                    type="text"
                    placeholder="Enter your full name"
                    required
                  />
                </div>
              </div>

              {/* Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1.5" htmlFor="email">Email</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-lg pointer-events-none">mail</span>
                    <input
                      className="w-full bg-[#F8FAFC] border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-xs font-medium text-[#0F172A] placeholder-gray-400 focus:bg-white focus:border-[#1A60F6] focus:ring-2 focus:ring-[#1A60F6]/20 outline-none transition-all"
                      id="email"
                      name="email"
                      type="email"
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#475569] mb-1.5" htmlFor="phone">Phone</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-lg pointer-events-none">call</span>
                    <input
                      className="w-full bg-[#F8FAFC] border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-xs font-medium text-[#0F172A] placeholder-gray-400 focus:bg-white focus:border-[#1A60F6] focus:ring-2 focus:ring-[#1A60F6]/20 outline-none transition-all"
                      id="phone"
                      name="phone"
                      type="tel"
                      placeholder="Enter your phone number"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* LinkedIn Profile */}
              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1.5" htmlFor="linkedin">LinkedIn Profile URL (Optional)</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-lg pointer-events-none">link</span>
                  <input
                    className="w-full bg-[#F8FAFC] border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-xs font-medium text-[#0F172A] placeholder-gray-400 focus:bg-white focus:border-[#1A60F6] focus:ring-2 focus:ring-[#1A60F6]/20 outline-none transition-all"
                    id="linkedin"
                    name="linkedin"
                    type="url"
                    placeholder="https://linkedin.com/in/yourprofile"
                  />
                </div>
              </div>

              {/* Cover Letter */}
              <div>
                <label className="block text-xs font-bold text-[#475569] mb-1.5" htmlFor="message">Cover Letter / Message</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-3.5 text-gray-400 text-lg pointer-events-none">edit_note</span>
                  <textarea
                    className="w-full bg-[#F8FAFC] border border-gray-200 rounded-xl py-3 pl-10 pr-4 text-xs font-medium text-[#0F172A] placeholder-gray-400 focus:bg-white focus:border-[#1A60F6] focus:ring-2 focus:ring-[#1A60F6]/20 outline-none transition-all"
                    id="message"
                    name="message"
                    rows="3"
                    placeholder="Tell us why you'd be a great fit..."
                  ></textarea>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#1A60F6] hover:bg-blue-700 text-white font-bold py-3.5 px-6 rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-500/25 transition-all hover:translate-y-[-1px] disabled:opacity-60 mt-2"
              >
                <span className="material-symbols-outlined text-base">send</span>
                {loading ? 'Submitting...' : 'Submit Application'}
              </button>
            </form>
          </div>

        </div>

        {/* ── BOTTOM BENEFITS / VALUE PROPOSITION BAR ── */}
        <div className="mt-10 bg-white rounded-3xl border border-gray-100 p-6 md:p-8 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
            
            {/* 1 · Meaningful Impact */}
            <div className="flex items-center gap-4 pt-4 sm:pt-0 sm:px-3 first:pl-0">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1A60F6] shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-2xl">favorite</span>
              </div>
              <div>
                <h4 className="text-xs font-black text-[#0F172A]">Meaningful Impact</h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  Contribute to advancing healthcare worldwide.
                </p>
              </div>
            </div>

            {/* 2 · Grow With Us */}
            <div className="flex items-center gap-4 pt-4 sm:pt-0 sm:px-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-[#059669] shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-2xl">trending_up</span>
              </div>
              <div>
                <h4 className="text-xs font-black text-[#0F172A]">Grow With Us</h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  Continuous learning and career development.
                </p>
              </div>
            </div>

            {/* 3 · Great Culture */}
            <div className="flex items-center gap-4 pt-4 sm:pt-0 sm:px-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-[#7C3AED] shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-2xl">group</span>
              </div>
              <div>
                <h4 className="text-xs font-black text-[#0F172A]">Great Culture</h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  Collaborative, inclusive and people-first environment.
                </p>
              </div>
            </div>

            {/* 4 · Employee Wellbeing */}
            <div className="flex items-center gap-4 pt-4 sm:pt-0 sm:px-3 last:pr-0">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#EA580C] shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-2xl">shield_heart</span>
              </div>
              <div>
                <h4 className="text-xs font-black text-[#0F172A]">Employee Wellbeing</h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  We care about your health, wellbeing and balance.
                </p>
              </div>
            </div>

          </div>
        </div>

      </main>
    </div>
  );
};

export default Careers;
