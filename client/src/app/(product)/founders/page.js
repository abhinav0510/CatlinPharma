"use client";

import React from 'react';
import { useSettings } from '../../../hooks/useSettings';
import { parseList } from '../../../utils/content';

/* ─── Static data ──────────────────────────────────────────────────────────── */
// People come from Admin > Settings > Leadership
const CARD_STYLE = { icon: 'person', iconBg: 'var(--color-brand-50)', iconColor: 'var(--color-brand-dark)' };

const STATS = [
  { icon: 'track_changes', label: 'Visionary Leadership',  desc: 'Guided by purpose, driven by impact.' },
  { icon: 'verified_user',  label: 'Proven Expertise',      desc: 'Experience across healthcare and pharmaceuticals.' },
  { icon: 'groups',         label: 'Unified Commitment',    desc: 'Dedicated to innovation, quality & global health.' },
  { icon: 'public',         label: 'Global Perspective',    desc: 'Building a healthier future together.' },
];

/* ─── SVG molecule ornament ────────────────────────────────────────────────── */
const MoleculeOrn = ({ className = '' }) => (
  <svg viewBox="0 0 220 220" fill="none" className={className} aria-hidden="true">
    <circle cx="110" cy="110" r="18" fill="var(--color-brand-200)" fillOpacity="0.7" />
    <circle cx="40"  cy="60"  r="13" fill="var(--color-brand-300)" fillOpacity="0.6" />
    <circle cx="180" cy="50"  r="10" fill="var(--color-brand-300)" fillOpacity="0.5" />
    <circle cx="30"  cy="170" r="8"  fill="#BAE6FD" fillOpacity="0.5" />
    <circle cx="190" cy="160" r="14" fill="var(--color-brand-200)" fillOpacity="0.6" />
    <circle cx="110" cy="30"  r="9"  fill="var(--color-brand-300)" fillOpacity="0.5" />
    <circle cx="110" cy="190" r="9"  fill="var(--color-brand-300)" fillOpacity="0.5" />
    <line x1="110" y1="110" x2="40"  y2="60"  stroke="var(--color-brand-300)" strokeWidth="2" strokeOpacity="0.5" />
    <line x1="110" y1="110" x2="180" y2="50"  stroke="var(--color-brand-300)" strokeWidth="2" strokeOpacity="0.5" />
    <line x1="110" y1="110" x2="30"  y2="170" stroke="var(--color-brand-300)" strokeWidth="2" strokeOpacity="0.5" />
    <line x1="110" y1="110" x2="190" y2="160" stroke="var(--color-brand-300)" strokeWidth="2" strokeOpacity="0.5" />
    <line x1="110" y1="110" x2="110" y2="30"  stroke="var(--color-brand-300)" strokeWidth="2" strokeOpacity="0.5" />
    <line x1="110" y1="110" x2="110" y2="190" stroke="var(--color-brand-300)" strokeWidth="2" strokeOpacity="0.5" />
  </svg>
);

/* ─── Founder Card ──────────────────────────────────────────────────────────── */
const FounderCard = ({ founder }) => (
  <div className="relative bg-white border border-[#E2E8F0] rounded-3xl p-8 pt-14 flex flex-col items-center text-center shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden group">
    {/* Dotted world-map ornament bottom-right */}
    <div className="absolute bottom-0 right-0 w-32 h-32 opacity-[0.12] pointer-events-none select-none">
      <svg viewBox="0 0 120 120" fill="none">
        {Array.from({ length: 10 }).map((_, r) =>
          Array.from({ length: 10 }).map((_, c) => (
            <circle key={`${r}-${c}`} cx={c * 13 + 6} cy={r * 13 + 6} r="2" fill="var(--color-secondary)" />
          ))
        )}
      </svg>
    </div>

    {/* Avatar with blue arc ring */}
    <div className="relative mb-6 shrink-0">
      {/* outer decorative arc ring */}
      <svg
        className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]"
        viewBox="0 0 176 176"
        fill="none"
      >
        <circle cx="88" cy="88" r="86" stroke="var(--color-brand-200)" strokeWidth="2" strokeDasharray="6 4" />
        <circle cx="88" cy="88" r="78" stroke="var(--color-secondary)" strokeWidth="3"
          strokeDasharray="220 300" strokeLinecap="round"
          style={{ transformOrigin: '88px 88px', transform: 'rotate(-90deg)' }}
        />
      </svg>

      {/* Photo */}
      <div className="w-36 h-36 rounded-full overflow-hidden border-4 border-white shadow-md relative z-10">
        {founder.image
          ? <img src={founder.image} alt={founder.name} className="w-full h-full object-cover" />
          : <span className="w-full h-full flex items-center justify-center bg-brand-50 text-brand-dark text-4xl font-black">{founder.name?.[0]}</span>}
      </div>

      {/* Role icon badge — bottom-right of photo */}
      <div
        className="absolute bottom-1 right-1 z-20 w-10 h-10 rounded-full border-2 border-white flex items-center justify-center shadow-md"
        style={{ background: founder.iconBg }}
      >
        <span className="material-symbols-outlined text-[18px]" style={{ color: founder.iconColor }}>
          {founder.icon}
        </span>
      </div>
    </div>

    {/* Name */}
    <h3 className="text-lg font-black text-secondary mb-1">{founder.name}</h3>

    {/* Divider */}
    <div className="w-8 h-[2px] bg-secondary rounded-full mb-2" />

    {/* Role */}
    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-brand mb-5 leading-snug px-4">
      {founder.role}
    </p>

    {/* Bio */}
    <p className="text-xs text-[#64748B] leading-relaxed relative z-10">{founder.bio}</p>
  </div>
);

/* ─── Page ──────────────────────────────────────────────────────────────────── */
const Founders = () => {
  const { settings, brand } = useSettings();
  const people = parseList(settings.leadership).filter((p) => p.name);

  return (
  <div
    className="min-h-screen bg-linear-to-br from-[#EAF1FF] via-[#F4F8FF] to-[#F8FAFC] pt-[72px]"
    style={{ fontFamily: 'var(--font-manrope, Inter), sans-serif' }}
  >
    {/* ═══ HERO / HEADER ═══════════════════════════════════════════════════════ */}
    <section className="relative overflow-hidden py-20 px-6 md:px-16">
      {/* DNA helix background — top-right */}
      <img
        src="/assets/about_dna_bg.png"
        alt=""
        className="absolute top-[-3rem] right-[-4rem] w-[420px] h-auto opacity-90 pointer-events-none select-none animate-about-mol-left"
        style={{ filter: 'drop-shadow(0 0 24px rgba(59,130,246,0.18))' }}
      />
      {/* Molecule ornament — top-right behind DNA */}
      <img
        src="/assets/about_molecule_right.png"
        alt=""
        className="absolute top-8 right-[320px] w-24 h-auto opacity-80 pointer-events-none select-none animate-about-mol-right"
      />
      {/* Molecule ornament — left edge */}
      <img
        src="/assets/about_molecule_left.png"
        alt=""
        className="absolute bottom-4 left-0 w-28 h-auto opacity-40 pointer-events-none select-none animate-about-mol-left"
      />

      <div className="max-w-7xl mx-auto relative z-10 text-center">
        {/* LEADERSHIP badge */}
        <div className="inline-flex items-center gap-2 px-5 py-2 bg-white border border-brand-200 rounded-full shadow-sm mb-6">
          <span className="material-symbols-outlined text-[18px] text-brand-dark">groups</span>
          <span className="text-xs font-black uppercase tracking-[0.2em] text-brand-dark">Leadership</span>
        </div>

        <h1 className="text-4xl md:text-6xl font-black text-[#0D304D] mb-4 leading-tight">
          Our Leadership
        </h1>

        {/* divider */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <span className="block w-16 h-[1.5px] bg-brand-200" />
          <span className="material-symbols-outlined text-[20px] text-secondary">medication</span>
          <span className="block w-16 h-[1.5px] bg-brand-200" />
        </div>

        <p className="text-sm md:text-base text-[#475569] leading-relaxed max-w-2xl mx-auto">
          Meet the people behind {brand.name}. Our leadership team is
          dedicated to advancing global health outcomes through rigorous science,
          operational excellence, and a commitment to better healthcare.
        </p>
      </div>
    </section>

    {/* ═══ FOUNDER CARDS ═══════════════════════════════════════════════════════ */}
    <section className="px-6 md:px-16 pb-16">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        {people.map((p, i) => (
          <FounderCard key={i} founder={{ ...CARD_STYLE, ...p }} />
        ))}
        {people.length === 0 && (
          <p className="md:col-span-3 text-center text-sm text-[#64748B]">Our leadership profiles will be published here soon.</p>
        )}
      </div>
    </section>

    {/* ═══ STAT / VALUE STRIP ══════════════════════════════════════════════════ */}
    <section className="px-6 md:px-16 pb-20">
      <div className="max-w-7xl mx-auto bg-white border border-[#E2E8F0] rounded-3xl px-8 py-8 shadow-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((s) => (
            <div key={s.label} className="flex items-start gap-4">
              {/* icon */}
              <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px] text-brand-dark">{s.icon}</span>
              </div>
              <div>
                <p className="text-sm font-black text-[#0F172A] leading-snug mb-0.5">{s.label}</p>
                <p className="text-xs text-[#64748B] leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  </div>
  );
};

export default Founders;
