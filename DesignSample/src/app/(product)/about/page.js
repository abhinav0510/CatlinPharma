"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useSettings } from '../../../hooks/useSettings';
import NavigationDrawer from '../../../components/NavigationDrawer';

// Dynamically import 3D WebGL component to prevent SSR issues
const CatlinBiotech3D = dynamic(() => import('../../../components/CatlinBiotech3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full max-w-[620px] aspect-[16/10.5] rounded-3xl bg-[#0B2046]/5 animate-pulse flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
    </div>
  ),
});

/* ─── Helper for rendering Rich Text content or plain text ─────────────────── */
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

/* ─── Core Values static representation ─────────────────────────────────────── */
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

const About = () => {
  const { settings, loading } = useSettings();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FCFD] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#20B8B0]/20 border-t-[#20B8B0] rounded-full animate-spin" />
      </div>
    );
  }

  // Dynamic custom fields
  const customFieldKeys = Object.keys(settings).filter(
    key => key.startsWith('about_custom_') && !key.endsWith('_title')
  );

  return (
    <div className="bg-[#F8FCFD] min-h-screen font-body-md text-[#526780] relative" style={{ fontFamily: 'var(--font-manrope, Inter), sans-serif' }}>
      {/* Main Page Container */}
      <main className="max-w-[1440px] mx-auto px-6 md:px-12 pt-4 pb-20 space-y-12">

        {/* ═══════════════════════════════════════════════════════════════════
            HERO SECTION — DISCOVER OUR JOURNEY
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative rounded-[2.5rem] bg-gradient-to-br from-[#F9FDFD] via-[#F3FAFA] via-[#EEF8FA] to-[#E5F5F3] p-6 md:p-12 lg:p-14 overflow-hidden border border-[#20B8B0]/20 shadow-sm">
          
          {/* Subtle Ambient Background Highlight */}
          <div className="absolute top-0 right-0 w-[55%] h-[80%] bg-[radial-gradient(ellipse_at_80%_30%,rgba(32,184,176,0.08)_0%,transparent_60%)] pointer-events-none z-0" />
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10 w-full">
            
            {/* LEFT COLUMN: Text & 4-Node Journey Timeline */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              
              {/* Category Pill Tag */}
              <div>
                <span className="text-[11px] font-black uppercase tracking-widest text-[#20B8B0] relative pb-1">
                  ABOUT CATLIN PHARMACEUTICALS
                  <span className="absolute bottom-0 left-0 w-6 h-[2px] bg-[#20B8B0] rounded-full" />
                </span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl md:text-5xl font-extrabold text-[#10243F] tracking-tight leading-tight">
                Discover Our <span className="bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] bg-clip-text text-transparent">Journey</span>
              </h1>

              {/* Intro Paragraph (Synced with settings.about_company_details) */}
              <div>
                <RichTextDisplay 
                  content={settings.about_company_details}
                  defaultContent="Founded in 2017 by a team of highly committed and experienced professionals, Catlin Pharmaceuticals Pvt. Ltd. was established with a clear vision—to make a meaningful difference in patients' lives by delivering high-quality, affordable, and trusted pharmaceutical solutions."
                />
              </div>

              {/* Journey Timeline (Strictly 4 Nodes: Mission -> What We Do -> Commitment -> Vision) */}
              <div className="relative pl-2 space-y-6 my-2">
                {/* Vertical connecting line */}
                <div className="absolute left-[21px] top-4 bottom-4 w-[2px] bg-gradient-to-b from-[#20B8B0] via-[#45C99A] to-[#238EDB] opacity-30 pointer-events-none" />

                {/* Node 1: Our Mission */}
                <div className="relative flex items-start gap-4 group">
                  <div className="w-10 h-10 rounded-full bg-[#EAF8F6] border border-[#A9E4D4] text-[#20B8B0] flex items-center justify-center shrink-0 z-10 shadow-2xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-lg font-bold">domain</span>
                  </div>
                  <div className="grow">
                    <h3 className="text-sm font-extrabold text-[#10243F]">Our Mission</h3>
                    <RichTextDisplay
                      content={settings.about_mission}
                      defaultContent="To improve lives through innovative, affordable, and reliable healthcare solutions. We are driven by the belief that &quot;Where there&apos;s a will, there&apos;s a way.&quot;"
                    />
                  </div>
                </div>

                {/* Node 2: What We Do */}
                <div className="relative flex items-start gap-4 group">
                  <div className="w-10 h-10 rounded-full bg-[#EAF8F6] border border-[#A9E4D4] text-[#20B8B0] flex items-center justify-center shrink-0 z-10 shadow-2xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-lg font-bold">science</span>
                  </div>
                  <div className="grow">
                    <h3 className="text-sm font-extrabold text-[#10243F]">What We Do</h3>
                    <RichTextDisplay
                      content={settings.about_what_we_do}
                      defaultContent="Our diverse portfolio covers OTC and prescription medicines in key therapeutic areas including Oncology, Gastroenterology, Antidiabetic, Antibiotics, Cardiovascular, Pain Management, and Gynaecology, among others."
                    />
                  </div>
                </div>

                {/* Node 3: Our Commitment */}
                <div className="relative flex items-start gap-4 group">
                  <div className="w-10 h-10 rounded-full bg-[#EAF8F6] border border-[#A9E4D4] text-[#20B8B0] flex items-center justify-center shrink-0 z-10 shadow-2xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-lg font-bold">verified</span>
                  </div>
                  <div className="grow">
                    <h3 className="text-sm font-extrabold text-[#10243F]">Our Commitment</h3>
                    <RichTextDisplay
                      content={settings.about_commitment}
                      defaultContent="Supported by world-class manufacturing facilities, advanced technology, stringent quality standards, and robust regulatory compliance, we ensure medicines that healthcare professionals and patients can rely on."
                    />
                  </div>
                </div>

                {/* Node 4: Our Vision */}
                <div className="relative flex items-start gap-4 group">
                  <div className="w-10 h-10 rounded-full bg-[#EAF8F6] border border-[#A9E4D4] text-[#20B8B0] flex items-center justify-center shrink-0 z-10 shadow-2xs group-hover:scale-105 transition-transform">
                    <span className="material-symbols-outlined text-lg font-bold">visibility</span>
                  </div>
                  <div className="grow">
                    <h3 className="text-sm font-extrabold text-[#10243F]">Our Vision</h3>
                    <RichTextDisplay
                      content={settings.about_vision}
                      defaultContent="To be the world's leading pharmaceutical company dedicated to humanity's quest for longer, healthier and happier lives through innovative medicines providing compelling patient benefits, differentiated clinical performance, and economic value."
                    />
                  </div>
                </div>

              </div>

              {/* Supporting Closing Description */}
              <div className="pt-4 border-t border-[#20B8B0]/15">
                <RichTextDisplay 
                  content={settings.about_text}
                  defaultContent="Through continuous innovation and scientific excellence, Catlin Pharmaceuticals aims to build a stronger healthcare ecosystem and contribute to a healthier future for communities across India."
                  className="text-xs text-[#526780] leading-relaxed font-medium"
                />
              </div>

            </div>

            {/* RIGHT COLUMN: 3D Scientific Visual */}
            <div className="lg:col-span-5 flex items-center justify-center">
              <CatlinBiotech3D />
            </div>

          </div>

          {/* FOUR FEATURE CARDS ROW */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10 relative z-10 pt-6 border-t border-[#20B8B0]/20">
            
            {/* Feature Card 1 */}
            <div className="bg-white/95 backdrop-blur-sm border border-[#DCECEF] rounded-2xl p-4.5 flex items-center gap-3.5 shadow-2xs hover:shadow-md hover:border-[#20B8B0]/40 transition-all">
              <div className="w-11 h-11 rounded-xl bg-[#EAF8F6] border border-[#A9E4D4] text-[#20B8B0] flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-xl font-bold">verified</span>
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-[#10243F]">
                  {settings.about_feature_1_title || "Quality Assured"}
                </h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  {settings.about_feature_1_desc || "All our products are manufactured under strict quality standards."}
                </p>
              </div>
            </div>

            {/* Feature Card 2 */}
            <div className="bg-white/95 backdrop-blur-sm border border-[#DCECEF] rounded-2xl p-4.5 flex items-center gap-3.5 shadow-2xs hover:shadow-md hover:border-[#20B8B0]/40 transition-all">
              <div className="w-11 h-11 rounded-xl bg-[#EAF8F6] border border-[#A9E4D4] text-[#20B8B0] flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-xl font-bold">eco</span>
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-[#10243F]">
                  {settings.about_feature_2_title || "Scientifically Formulated"}
                </h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  {settings.about_feature_2_desc || "Evidence-based formulations for effective and safe results."}
                </p>
              </div>
            </div>

            {/* Feature Card 3 */}
            <div className="bg-white/95 backdrop-blur-sm border border-[#DCECEF] rounded-2xl p-4.5 flex items-center gap-3.5 shadow-2xs hover:shadow-md hover:border-[#20B8B0]/40 transition-all">
              <div className="w-11 h-11 rounded-xl bg-[#EAF8F6] border border-[#A9E4D4] text-[#20B8B0] flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-xl font-bold">domain</span>
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-[#10243F]">
                  {settings.about_feature_3_title || "Advanced Manufacturing"}
                </h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  {settings.about_feature_3_desc || "State-of-the-art facilities and cutting-edge technology."}
                </p>
              </div>
            </div>

            {/* Feature Card 4 */}
            <div className="bg-white/95 backdrop-blur-sm border border-[#DCECEF] rounded-2xl p-4.5 flex items-center gap-3.5 shadow-2xs hover:shadow-md hover:border-[#20B8B0]/40 transition-all">
              <div className="w-11 h-11 rounded-xl bg-[#EAF8F6] border border-[#A9E4D4] text-[#20B8B0] flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-xl font-bold">group</span>
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-[#10243F]">
                  {settings.about_feature_4_title || "Better Health Outcomes"}
                </h4>
                <p className="text-[11px] text-[#64748B] font-medium leading-tight mt-0.5">
                  {settings.about_feature_4_desc || "Committed to delivering products that improve and save lives."}
                </p>
              </div>
            </div>

          </div>

        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            CORE VALUES & PRINCIPLES SECTION
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-white rounded-3xl p-8 md:p-12 shadow-[0_8px_30px_rgba(16,36,63,0.06)] border border-[#20B8B0]/14 space-y-8">
          
          {/* Section Header */}
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-3">
              <span className="block w-8 h-[1.5px] bg-[#20B8B0]" />
              <span className="text-xs font-black uppercase tracking-[0.2em] text-[#20B8B0]">Principles &amp; Values</span>
              <span className="block w-8 h-[1.5px] bg-[#20B8B0]" />
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-[#10243F]">Our Core Values &amp; Principles</h2>
            <div className="w-10 h-[3px] bg-[#20B8B0] rounded-full mx-auto mt-2" />
          </div>

          {/* Guiding Principles card from CMS if provided */}
          {settings.about_values && settings.about_values.trim() !== '' && (
            <div className="bg-[#F8FCFD] border border-[#DCECEF] rounded-2xl p-6 md:p-8">
              <h3 className="text-base font-extrabold text-[#10243F] mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#20B8B0]">verified_user</span> Guiding Principles
              </h3>
              <RichTextDisplay
                content={settings.about_values}
                defaultContent=""
                className="text-sm text-[#526780] leading-relaxed"
              />
            </div>
          )}

          {/* Core Values Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
            {CORE_VALUES.map((v) => (
              <div key={v.label} className="flex flex-col items-center text-center gap-3 p-4 rounded-2xl bg-[#F8FCFD] border border-[#E8F3F5] hover:border-[#20B8B0]/40 transition-all group">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xs transition-transform duration-300 group-hover:scale-110"
                  style={{ background: v.bg, border: `1.5px solid ${v.border}` }}
                >
                  <span
                    className="material-symbols-outlined text-2xl"
                    style={{ color: v.color }}
                  >
                    {v.icon}
                  </span>
                </div>
                <p className="font-extrabold text-sm" style={{ color: v.color }}>
                  {v.label}
                </p>
                <p className="text-xs text-[#64748B] leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>

        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            DYNAMIC CUSTOM CMS FIELDS
            ═══════════════════════════════════════════════════════════════════ */}
        {customFieldKeys.length > 0 && (
          <section className="space-y-8">
            {customFieldKeys.map((key, index) => {
              const isEven = index % 2 === 0;
              const title = settings[`${key}_title`] || 'Additional Information';
              const content = settings[key];
              if (!content) return null;

              return (
                <div key={key} className="bg-white rounded-3xl p-8 md:p-10 border border-[#20B8B0]/14 shadow-sm">
                  <div className={`flex flex-col ${isEven ? 'md:flex-row' : 'md:flex-row-reverse'} gap-8 items-center`}>
                    <div className="w-full md:w-5/12 flex justify-center">
                      <div className="w-full max-w-[320px] aspect-square rounded-2xl bg-gradient-to-br from-[#EAF8F6] to-[#EEF8FA] flex items-center justify-center relative overflow-hidden group border border-[#20B8B0]/20">
                        <span className="material-symbols-outlined text-[80px] text-[#20B8B0]/40 group-hover:scale-110 transition-transform duration-500">
                          {isEven ? 'corporate_fare' : 'military_tech'}
                        </span>
                      </div>
                    </div>
                    <div className="w-full md:w-7/12 space-y-4">
                      <span className="inline-block px-3.5 py-1 bg-[#EAF8F6] text-[#20B8B0] border border-[#A9E4D4] rounded-full text-xs font-bold uppercase tracking-wider">Explore</span>
                      <h2 className="text-2xl font-extrabold text-[#10243F]">{title}</h2>
                      <div className="w-8 h-[2px] bg-[#20B8B0] rounded-full" />
                      <RichTextDisplay content={content} defaultContent="" className="text-sm text-[#526780] leading-relaxed" />
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            CTA BANNER
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative rounded-[2.5rem] bg-gradient-to-r from-[#EAF9F5] via-[#EEF8FA] to-[#E7F4FB] p-8 md:p-12 border border-white shadow-md overflow-hidden">
          
          {/* Subtle Decorative Wave */}
          <div className="absolute inset-0 pointer-events-none opacity-30 z-0">
            <svg viewBox="0 0 1000 300" className="w-full h-full object-cover">
              <path d="M 0,150 Q 250,50 500,150 T 1000,150" stroke="#45C99A" strokeWidth="2" fill="none" opacity="0.4" />
              <path d="M 0,200 Q 300,100 600,200 T 1200,200" stroke="#238EDB" strokeWidth="2" fill="none" opacity="0.3" />
            </svg>
          </div>

          <div className="flex flex-col md:flex-row gap-8 items-center justify-between relative z-10 w-full">
            <div className="space-y-3 max-w-xl">
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#10243F] tracking-tight">
                Ready to Connect With Us?
              </h2>
              <p className="text-sm md:text-base text-[#526780] leading-relaxed">
                Explore our vast range of products or get in touch with our team for more information.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <Link
                href="/#products"
                className="h-12 px-6 bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] hover:opacity-95 text-white rounded-full font-bold text-xs tracking-wider inline-flex items-center gap-2 shadow-sm transition-all"
              >
                <span>View Products</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </Link>
              <Link
                href="/#contact"
                className="h-12 px-6 bg-white border border-[#DCECEF] hover:bg-[#EEF8FA] text-[#10243F] rounded-full font-bold text-xs tracking-wider inline-flex items-center gap-2 shadow-xs transition-all"
              >
                <span>Contact Us</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            STATISTICS SECTION (CMS Controlled)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-white rounded-3xl p-6 md:p-8 shadow-[0_8px_30px_rgba(16,36,63,0.06)] border border-[#20B8B0]/14">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            
            {/* Stat 1: Years of Excellence */}
            <div className="p-4 rounded-2xl bg-[#F8FCFD] border border-[#E8F3F5] space-y-1">
              <div className="w-10 h-10 rounded-xl bg-[#EAF8F6] text-[#20B8B0] flex items-center justify-center mx-auto mb-2">
                <span className="material-symbols-outlined text-xl">workspace_premium</span>
              </div>
              <div className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] bg-clip-text text-transparent">
                {settings.stat_years || "20+"}
              </div>
              <div className="text-xs font-bold text-[#10243F]">Years of Excellence</div>
            </div>

            {/* Stat 2: Quality Products */}
            <div className="p-4 rounded-2xl bg-[#F8FCFD] border border-[#E8F3F5] space-y-1">
              <div className="w-10 h-10 rounded-xl bg-[#EAF8F6] text-[#20B8B0] flex items-center justify-center mx-auto mb-2">
                <span className="material-symbols-outlined text-xl">grid_view</span>
              </div>
              <div className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] bg-clip-text text-transparent">
                {settings.stat_products || "300+"}
              </div>
              <div className="text-xs font-bold text-[#10243F]">Quality Products</div>
            </div>

            {/* Stat 3: Countries Served */}
            <div className="p-4 rounded-2xl bg-[#F8FCFD] border border-[#E8F3F5] space-y-1">
              <div className="w-10 h-10 rounded-xl bg-[#EAF8F6] text-[#20B8B0] flex items-center justify-center mx-auto mb-2">
                <span className="material-symbols-outlined text-xl">public</span>
              </div>
              <div className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] bg-clip-text text-transparent">
                {settings.stat_countries || "25+"}
              </div>
              <div className="text-xs font-bold text-[#10243F]">Countries Served</div>
            </div>

            {/* Stat 4: Commitment to Quality */}
            <div className="p-4 rounded-2xl bg-[#F8FCFD] border border-[#E8F3F5] space-y-1">
              <div className="w-10 h-10 rounded-xl bg-[#EAF8F6] text-[#20B8B0] flex items-center justify-center mx-auto mb-2">
                <span className="material-symbols-outlined text-xl">verified_user</span>
              </div>
              <div className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] bg-clip-text text-transparent">
                {settings.stat_commitment || "100%"}
              </div>
              <div className="text-xs font-bold text-[#10243F]">Commitment to Quality</div>
            </div>

          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#E3F0F2] py-8 px-6 md:px-12 text-center text-xs text-[#64748B]">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} {settings.site_name || 'Catlin Pharmaceuticals Pvt. Ltd.'}. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/#products" className="hover:text-[#20B8B0] transition-colors">Products</Link>
            <Link href="/dealers" className="hover:text-[#20B8B0] transition-colors">Dealers</Link>
            <Link href="/blogs" className="hover:text-[#20B8B0] transition-colors">Blogs</Link>
            <Link href="/gallery" className="hover:text-[#20B8B0] transition-colors">Media</Link>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default About;
