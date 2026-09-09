"use client";

import React from 'react';
import Link from 'next/link';
import { useSettings } from '../../../hooks/useSettings';

/* ─── Helper for rendering Rich Text content or fallback ──────────────────── */
const RichTextDisplay = ({ content, defaultContent, className = "text-xs md:text-sm text-[#475569] leading-relaxed font-medium" }) => {
  const textToRender = content && content.trim() ? content : defaultContent;
  if (!textToRender) return null;

  // Check if content has HTML markup from RichTextEditor
  if (/<[a-z][\s\S]*>/i.test(textToRender)) {
    return (
      <div
        className={`prose prose-sm max-w-none text-[#475569] leading-relaxed [&_p]:mb-1.5 [&_p:last-child]:mb-0 [&_strong]:text-[#0F172A] [&_strong]:font-bold [&_b]:text-[#0F172A] [&_b]:font-bold [&_u]:underline ${className}`}
        dangerouslySetInnerHTML={{ __html: textToRender }}
      />
    );
  }

  return <p className={className}>{textToRender}</p>;
};

/* ─── Core Values static data ─────────────────────────────────────────────── */
const CORE_VALUES = [
  {
    icon: 'verified_user',
    label: 'Quality',
    color: '#0D9488',
    bg: '#E6F4F1',
    border: '#B2E3D9',
    desc: 'We uphold the highest standards in everything we do.',
  },
  {
    icon: 'handshake',
    label: 'Integrity',
    color: '#10B981',
    bg: '#ECFDF5',
    border: '#A7F3D0',
    desc: 'We act with honesty, transparency, and strong ethical principles.',
  },
  {
    icon: 'lightbulb',
    label: 'Innovation',
    color: '#3B82F6',
    bg: '#EFF6FF',
    border: '#BFDBFE',
    desc: 'We embrace innovation to create better solutions for a healthier tomorrow.',
  },
  {
    icon: 'favorite',
    label: 'Patient-Centricity',
    color: '#F43F5E',
    bg: '#FFF1F2',
    border: '#FECDD3',
    desc: 'Our patients are at the heart of every decision we make.',
  },
  {
    icon: 'public',
    label: 'Global Collaboration',
    color: '#8B5CF6',
    bg: '#F5F3FF',
    border: '#DDD6FE',
    desc: 'We believe in the power of partnerships to make a global impact.',
  },
];

/* ─── Component ────────────────────────────────────────────────────────────── */
const About = () => {
  const { settings, loading } = useSettings();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
      </div>
    );
  }

  // Dynamic custom fields
  const customFieldKeys = Object.keys(settings).filter(
    key => key.startsWith('about_custom_') && !key.endsWith('_title')
  );

  return (
    <div className="flex flex-col bg-[#F8FAFC] min-h-screen pt-[72px]" style={{ fontFamily: 'var(--font-manrope, Inter), sans-serif' }}>

      {/* ═══════════════════════════════════════════════════════════════════
          HERO & DISCOVER OUR JOURNEY SECTION — High Fidelity Clinical Redesign
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="py-12 md:py-16 px-4 md:px-8 max-w-[1320px] mx-auto w-full">
        {/* Outer Card Container */}
        <div className="relative overflow-hidden bg-linear-to-br from-[#F2F9F7] via-[#FAFCFB] to-[#EEF8F5] border border-teal-100/80 rounded-[32px] md:rounded-[40px] p-6 md:p-12 shadow-xl shadow-teal-900/5">
          
          {/* Background subtle pattern */}
          <div 
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%20D9488' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
            }}
          />

          {/* Main 2-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
            
            {/* ── LEFT COLUMN: Text, Timeline Nodes ── */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              
              {/* Category Pill Tag */}
              <div className="mb-2">
                <span className="text-[11px] font-black uppercase tracking-widest text-[#0D9488] relative pb-1">
                  ABOUT CATLIN PHARMACEUTICALS
                  <span className="absolute bottom-0 left-0 w-6 h-[2px] bg-[#0D9488] rounded-full" />
                </span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl md:text-5xl font-black text-[#0F172A] tracking-tight leading-tight mb-4">
                Discover Our <span className="text-[#0D9488]">Journey</span>
              </h1>

              {/* Intro Paragraph (Synced with settings.about_company_details) */}
              <div className="mb-6">
                <RichTextDisplay 
                  content={settings.about_company_details}
                  defaultContent="Founded in 2017 by a team of highly committed and experienced professionals, Catlin Pharmaceuticals Pvt. Ltd. was established with a clear vision—to make a meaningful difference in patients' lives by delivering high-quality, affordable, and trusted pharmaceutical solutions."
                />
              </div>

              {/* Timeline Feature Nodes with Vertical Connecting Bar */}
              <div className="relative pl-2 space-y-6 my-2">
                {/* Vertical gradient connecting bar */}
                <div className="absolute left-[21px] top-4 bottom-4 w-[2px] bg-linear-to-b from-[#0D9488] via-[#5EEAD4] to-[#0D9488] opacity-40 pointer-events-none" />

                {/* Node 1: Our Mission */}
                <div className="relative flex items-start gap-4 group">
                  <div className="w-10 h-10 rounded-full bg-[#E6F4F1] border border-[#B2E3D9] text-[#0D9488] flex items-center justify-center shrink-0 z-10 shadow-2xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-lg font-bold">domain</span>
                  </div>
                  <div className="grow">
                    <h3 className="text-sm font-black text-[#0D9488]">Our Mission</h3>
                    <RichTextDisplay
                      content={settings.about_mission}
                      defaultContent="To improve lives through innovative, affordable, and reliable healthcare solutions. We are driven by the belief that &quot;Where there&apos;s a will, there&apos;s a way.&quot;"
                    />
                  </div>
                </div>

                {/* Node 2: What We Do */}
                <div className="relative flex items-start gap-4 group">
                  <div className="w-10 h-10 rounded-full bg-[#E6F4F1] border border-[#B2E3D9] text-[#0D9488] flex items-center justify-center shrink-0 z-10 shadow-2xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-lg font-bold">science</span>
                  </div>
                  <div className="grow">
                    <h3 className="text-sm font-black text-[#0D9488]">What We Do</h3>
                    <RichTextDisplay
                      content={settings.about_what_we_do}
                      defaultContent="Our diverse portfolio covers OTC and prescription medicines in key therapeutic areas including Oncology, Gastroenterology, Antidiabetic, Antibiotics, Cardiovascular, Pain Management, and Gynaecology, among others."
                    />
                  </div>
                </div>

                {/* Node 3: Our Commitment */}
                <div className="relative flex items-start gap-4 group">
                  <div className="w-10 h-10 rounded-full bg-[#E6F4F1] border border-[#B2E3D9] text-[#0D9488] flex items-center justify-center shrink-0 z-10 shadow-2xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-lg font-bold">verified</span>
                  </div>
                  <div className="grow">
                    <h3 className="text-sm font-black text-[#0D9488]">Our Commitment</h3>
                    <RichTextDisplay
                      content={settings.about_commitment}
                      defaultContent="Supported by world-class manufacturing facilities, advanced technology, stringent quality standards, and robust regulatory compliance, we ensure medicines that healthcare professionals and patients can rely on."
                    />
                  </div>
                </div>

                {/* Node 4: Research & Development */}
                <div className="relative flex items-start gap-4 group">
                  <div className="w-10 h-10 rounded-full bg-[#E6F4F1] border border-[#B2E3D9] text-[#0D9488] flex items-center justify-center shrink-0 z-10 shadow-2xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-lg font-bold">biotech</span>
                  </div>
                  <div className="grow">
                    <h3 className="text-sm font-black text-[#0D9488]">Research &amp; Development</h3>
                    <RichTextDisplay
                      content={settings.about_rnd}
                      defaultContent="Our R&amp;D capabilities span the entire product development lifecycle—from dossier development and chemical synthesis to formulation development, analytical studies, and stability testing."
                    />
                  </div>
                </div>

                {/* Node 5: Our Vision (Synced if provided) */}
                {settings.about_vision && settings.about_vision.trim() !== '' && (
                  <div className="relative flex items-start gap-4 group">
                    <div className="w-10 h-10 rounded-full bg-[#E6F4F1] border border-[#B2E3D9] text-[#0D9488] flex items-center justify-center shrink-0 z-10 shadow-2xs group-hover:scale-105 transition-transform">
                      <span className="material-symbols-outlined text-lg font-bold">visibility</span>
                    </div>
                    <div className="grow">
                      <h3 className="text-sm font-black text-[#0D9488]">Our Vision</h3>
                      <RichTextDisplay
                        content={settings.about_vision}
                        defaultContent=""
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Closing Paragraph */}
              <p className="text-xs text-[#475569] leading-relaxed font-medium mt-6 pt-2 border-t border-teal-100/60">
                Through continuous innovation and scientific excellence, Catlin Pharmaceuticals aims to build a stronger healthcare ecosystem and contribute to a healthier future for communities across India.
              </p>

            </div>

            {/* ── RIGHT COLUMN: 3D Capsule & DNA Composite ── */}
            <div className="lg:col-span-5 relative flex items-center justify-center min-h-[380px] md:min-h-[460px]">
              
              {/* Soft background glow ring */}
              <div className="absolute w-[320px] h-[320px] md:w-[400px] md:h-[400px] rounded-full bg-linear-to-tr from-teal-400/20 via-blue-400/15 to-transparent blur-3xl" />
              
              {/* Decorative Concentric Circle Rings */}
              <div className="absolute w-72 h-72 md:w-96 md:h-96 rounded-full border border-teal-200/40 pointer-events-none animate-pulse" />
              <div className="absolute w-60 h-60 md:w-80 md:h-80 rounded-full border border-teal-300/30 pointer-events-none" />

              {/* DNA helix background */}
              <img
                src="/assets/about_dna_bg.png"
                alt="DNA Helix"
                className="absolute inset-0 w-full h-full object-contain opacity-95 animate-about-mol-left"
                style={{ filter: 'drop-shadow(0 0 25px rgba(13,148,136,0.25))' }}
              />

              {/* Molecules */}
              <img
                src="/assets/about_molecule_top.png"
                alt=""
                className="absolute top-4 left-4 w-24 md:w-28 h-auto opacity-95 animate-about-mol-top"
              />
              <img
                src="/assets/about_molecule_right.png"
                alt=""
                className="absolute bottom-6 right-4 w-24 md:w-28 h-auto opacity-95 animate-about-mol-right"
              />
              <img
                src="/assets/about_molecule_left.png"
                alt=""
                className="absolute left-2 top-1/2 -translate-y-1/2 w-16 md:w-20 h-auto opacity-85 animate-about-mol-left"
              />

              {/* 3D Blue Capsule */}
              <img
                src="/assets/about_pill.png"
                alt="Catlin Pharmaceutical Capsule"
                className="relative z-10 w-64 md:w-80 lg:w-88 h-auto object-contain animate-about-pill"
                style={{ filter: 'drop-shadow(0 20px 35px rgba(13,148,136,0.30))' }}
              />

              {/* Floating Health Shield Cross Badge */}
              <div className="absolute bottom-4 right-4 md:bottom-8 md:right-6 z-20 w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-[#0D9488] border-2 border-white text-white flex items-center justify-center shadow-lg shadow-teal-900/20">
                <span className="material-symbols-outlined text-2xl font-bold">add</span>
              </div>
            </div>

          </div>

          {/* ── BOTTOM 4 VALUE PROPOSITION CARDS ROW ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10 relative z-10 pt-6 border-t border-teal-100/80">
            
            {/* Card 1: Quality Assured */}
            <div className="bg-white/90 backdrop-blur-sm border border-teal-100/90 rounded-2xl p-4.5 flex items-center gap-3.5 shadow-2xs hover:shadow-md transition-all">
              <div className="w-11 h-11 rounded-xl bg-[#E6F4F1] border border-[#B2E3D9] text-[#0D9488] flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-xl font-bold">verified</span>
              </div>
              <div>
                <h4 className="text-xs font-black text-[#0F172A]">Quality Assured</h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  All our products are manufactured under strict quality standards.
                </p>
              </div>
            </div>

            {/* Card 2: Scientifically Formulated */}
            <div className="bg-white/90 backdrop-blur-sm border border-teal-100/90 rounded-2xl p-4.5 flex items-center gap-3.5 shadow-2xs hover:shadow-md transition-all">
              <div className="w-11 h-11 rounded-xl bg-[#E6F4F1] border border-[#B2E3D9] text-[#0D9488] flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-xl font-bold">eco</span>
              </div>
              <div>
                <h4 className="text-xs font-black text-[#0F172A]">Scientifically Formulated</h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  Evidence-based formulations for effective and safe results.
                </p>
              </div>
            </div>

            {/* Card 3: Advanced Manufacturing */}
            <div className="bg-white/90 backdrop-blur-sm border border-teal-100/90 rounded-2xl p-4.5 flex items-center gap-3.5 shadow-2xs hover:shadow-md transition-all">
              <div className="w-11 h-11 rounded-xl bg-[#E6F4F1] border border-[#B2E3D9] text-[#0D9488] flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-xl font-bold">domain</span>
              </div>
              <div>
                <h4 className="text-xs font-black text-[#0F172A]">Advanced Manufacturing</h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  State-of-the-art facilities and cutting-edge technology.
                </p>
              </div>
            </div>

            {/* Card 4: Better Health Outcomes */}
            <div className="bg-white/90 backdrop-blur-sm border border-teal-100/90 rounded-2xl p-4.5 flex items-center gap-3.5 shadow-2xs hover:shadow-md transition-all">
              <div className="w-11 h-11 rounded-xl bg-[#E6F4F1] border border-[#B2E3D9] text-[#0D9488] flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-xl font-bold">group</span>
              </div>
              <div>
                <h4 className="text-xs font-black text-[#0F172A]">Better Health Outcomes</h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  Committed to delivering products that improve and save lives.
                </p>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          CORE VALUES & PRINCIPLES SECTION (Synced with settings.about_values)
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="bg-[#F8FAFC] py-16 px-6 md:px-16">
        {/* heading */}
        <div className="max-w-7xl mx-auto text-center mb-12">
          <div className="inline-flex items-center gap-3 mb-2">
            <span className="block w-8 h-[1.5px] bg-teal-300" />
            <span className="text-xs font-black uppercase tracking-[0.2em] text-[#0D9488]">Principles &amp; Values</span>
            <span className="block w-8 h-[1.5px] bg-teal-300" />
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-[#0F172A]">Our Core Values &amp; Principles</h2>
          <div className="w-10 h-[3px] bg-[#0D9488] rounded-full mx-auto mt-3" />
        </div>

        {/* Custom / Dynamic Values text from Admin Panel if provided */}
        {settings.about_values && settings.about_values.trim() !== '' && (
          <div className="max-w-7xl mx-auto mb-10 bg-white border border-[#E2E8F0] rounded-3xl p-6 md:p-8 shadow-sm">
            <h3 className="text-lg font-bold text-[#0F172A] mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#0D9488]">verified_user</span> Guiding Principles
            </h3>
            <RichTextDisplay
              content={settings.about_values}
              defaultContent=""
              className="text-sm text-[#475569] leading-relaxed"
            />
          </div>
        )}

        {/* values card container */}
        <div className="max-w-7xl mx-auto bg-white border border-[#E2E8F0] rounded-3xl px-8 py-10 shadow-sm">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8 md:gap-6">
            {CORE_VALUES.map((v) => (
              <div key={v.label} className="flex flex-col items-center text-center gap-4 group">
                {/* icon circle */}
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center shadow-2xs transition-transform duration-300 group-hover:scale-110"
                  style={{ background: v.bg, border: `1.5px solid ${v.border}` }}
                >
                  <span
                    className="material-symbols-outlined text-[28px]"
                    style={{ color: v.color }}
                  >
                    {v.icon}
                  </span>
                </div>
                {/* label */}
                <p className="font-black text-sm" style={{ color: v.color }}>
                  {v.label}
                </p>
                {/* description */}
                <p className="text-xs text-[#64748B] leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          DYNAMIC CUSTOM FIELDS
          ═══════════════════════════════════════════════════════════════════ */}
      {customFieldKeys.length > 0 && (
        <section className="bg-white py-16 px-6 md:px-16">
          <div className="max-w-7xl mx-auto space-y-16">
            {customFieldKeys.map((key, index) => {
              const isEven = index % 2 === 0;
              const title = settings[`${key}_title`] || 'Additional Information';
              const content = settings[key];
              if (!content) return null;

              return (
                <div key={key} className={`flex flex-col ${isEven ? 'md:flex-row' : 'md:flex-row-reverse'} gap-10 items-center`}>
                  <div className="w-full md:w-1/2 flex justify-center">
                    <div className="w-full max-w-[400px] aspect-square rounded-3xl bg-linear-to-br from-[#EFF6FF] to-[#F5F3FF] flex items-center justify-center relative overflow-hidden group shadow-sm border border-[#E2E8F0]">
                      <div className="absolute inset-0 bg-[#0D9488]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      <span className="material-symbols-outlined text-[100px] text-[#0D9488]/20 group-hover:scale-110 transition-transform duration-500">
                        {isEven ? 'corporate_fare' : 'military_tech'}
                      </span>
                    </div>
                  </div>
                  <div className="w-full md:w-1/2 space-y-4">
                    <span className="inline-block px-4 py-1.5 bg-[#E6F4F1] text-[#0D9488] border border-[#B2E3D9] rounded-full text-xs font-bold uppercase tracking-wider">Explore</span>
                    <h2 className="text-2xl md:text-3xl font-black text-[#0F172A]">{title}</h2>
                    <div className="w-8 h-[2px] bg-[#0D9488] rounded-full" />
                    <RichTextDisplay content={content} defaultContent="" className="text-sm text-[#475569] leading-relaxed" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          CTA BANNER
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="py-16 px-6 md:px-16 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto">
          <div className="relative rounded-[2.5rem] overflow-hidden bg-linear-to-r from-[#0D9488] to-[#059669] px-10 py-16 text-center shadow-xl">
            {/* faint ornament */}
            <img src="/assets/about_dna_bg.png" alt="" className="absolute right-[-60px] top-[-40px] w-72 h-auto opacity-10 pointer-events-none select-none rotate-[15deg]" />
            <img src="/assets/about_molecule_left.png" alt="" className="absolute left-[-30px] bottom-[-20px] w-48 h-auto opacity-10 pointer-events-none select-none" />

            <div className="relative z-10 max-w-2xl mx-auto space-y-6">
              <h2 className="text-3xl md:text-4xl font-black text-white">Ready to Connect With Us?</h2>
              <p className="text-teal-100 text-sm md:text-base leading-relaxed">
                Explore our vast range of products or get in touch with our team for more information.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
                <Link
                  href="/#products"
                  className="inline-flex items-center justify-center gap-2 bg-white text-[#0D9488] font-black text-sm px-8 py-3.5 rounded-full shadow-md hover:bg-teal-50 transition-colors"
                >
                  View Products
                </Link>
                <Link
                  href="/#contact"
                  className="inline-flex items-center justify-center gap-2 bg-white/10 border border-white/30 text-white font-bold text-sm px-8 py-3.5 rounded-full hover:bg-white/20 transition-colors"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};

export default About;
