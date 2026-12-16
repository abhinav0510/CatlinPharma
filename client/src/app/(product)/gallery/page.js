"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { fetchApi } from '../../../utils/api';
import { useSettings } from '../../../hooks/useSettings';

/* ─── Category config ───────────────────────────────────────────────────────── */
const CATEGORIES = [
  { key: 'all',               label: 'All',               icon: 'grid_view' },
  { key: 'Labs & Research',   label: 'Labs & Research',   icon: 'biotech' },
  { key: 'Manufacturing',     label: 'Manufacturing',     icon: 'factory' },
  { key: 'Quality Control',   label: 'Quality Control',   icon: 'verified_user' },
  { key: 'Corporate',         label: 'Corporate',         icon: 'corporate_fare' },
  { key: 'Events',            label: 'Events',            icon: 'event' },
];


/* ─── helpers ───────────────────────────────────────────────────────────────── */
const parseImages = (imageUrls) =>
  imageUrls ? imageUrls.split(',').map(u => u.trim()).filter(Boolean) : [];

/* ─── Lightbox ──────────────────────────────────────────────────────────────── */
const Lightbox = ({ post, onClose }) => {
  const images = parseImages(post.imageUrls);
  const [slide, setSlide] = useState(0);
  const prev = () => setSlide(s => (s === 0 ? images.length - 1 : s - 1));
  const next = () => setSlide(s => (s === images.length - 1 ? 0 : s + 1));

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowLeft') prev(); if (e.key === 'ArrowRight') next(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-3xl overflow-hidden max-w-4xl w-full shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-30 w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>

        {/* Image */}
        <div className="relative" style={{ aspectRatio: '16/9' }}>
          {images.length > 0 ? (
            <img src={images[slide]} alt={post.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-primary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-6xl text-brand-300">photo_library</span>
            </div>
          )}

          {images.length > 1 && (
            <>
              <button onClick={prev} className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors z-20">
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <button onClick={next} className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors z-20">
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
                {images.map((_, i) => (
                  <button key={i} onClick={() => setSlide(i)} className={`h-1.5 rounded-full transition-all ${i === slide ? 'w-6 bg-white' : 'w-1.5 bg-white/50'}`} />
                ))}
              </div>
              <span className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-full bg-black/50 text-white text-[11px] font-bold">
                {slide + 1} / {images.length}
              </span>
            </>
          )}
        </div>

        {/* Info */}
        <div className="p-6">
          <h3 className="text-lg font-black text-[#0F172A] mb-2">{post.title}</h3>
          {post.description && (
            <div
              className="text-sm text-[#64748B] leading-relaxed prose prose-sm"
              dangerouslySetInnerHTML={{ __html: post.description || '' }}
            />
          )}
        </div>
      </div>
    </div>
  );
};

/* ─── Gallery Card ──────────────────────────────────────────────────────────── */
const GalleryCard = ({ post, onClick }) => {
  const images = parseImages(post.imageUrls);
  const thumb  = images[0] || null;
  const count  = images.length;

  return (
    <div
      className="group cursor-pointer"
      onClick={onClick}
    >
      {/* Thumbnail */}
      <div className="relative rounded-2xl overflow-hidden bg-primary-container mb-3" style={{ aspectRatio: '4/3' }}>
        {thumb ? (
          <img
            src={thumb}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="material-symbols-outlined text-5xl text-brand-300">photo_library</span>
          </div>
        )}

        {/* hover overlay */}
        <div className="absolute inset-0 bg-secondary/0 group-hover:bg-secondary/20 transition-colors duration-300 flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 w-12 h-12 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
            <span className="material-symbols-outlined text-[22px] text-secondary">open_in_full</span>
          </div>
        </div>

        {/* photo count badge top-right */}
        {count > 1 && (
          <div className="absolute top-2.5 right-2.5 px-2.5 py-1 bg-black/55 text-white text-[10px] font-black rounded-full backdrop-blur-sm flex items-center gap-1">
            <span className="material-symbols-outlined text-[11px]">photo_library</span>
            {count}
          </div>
        )}
      </div>

      {/* Meta row */}
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-brand-50 border border-brand-200 flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[13px] text-brand-dark">photo_library</span>
        </div>
        <span className="text-sm font-bold text-[#0F172A] group-hover:text-secondary transition-colors leading-tight flex-1 line-clamp-1">
          {post.title}
        </span>
        <span className="text-xs font-bold text-brand shrink-0 whitespace-nowrap">{count} Photos</span>
      </div>
    </div>
  );
};

/* ─── Skeleton Card ─────────────────────────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="animate-pulse">
    <div className="rounded-2xl bg-[#E2E8F0] mb-3" style={{ aspectRatio: '4/3' }} />
    <div className="flex items-center gap-2">
      <div className="w-7 h-7 rounded-lg bg-[#E2E8F0]" />
      <div className="h-4 bg-[#E2E8F0] rounded flex-1" />
      <div className="h-4 bg-[#E2E8F0] rounded w-16" />
    </div>
  </div>
);

/* ─── Page ──────────────────────────────────────────────────────────────────── */
const Gallery = () => {
  const { brand } = useSettings();
  const [posts, setPosts]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [activeTab, setActiveTab]   = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [lightbox, setLightbox]     = useState(null); // post object

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await fetchApi('/api/gallery');
        if (res.ok) {
          const data = await res.json();
          setPosts(Array.isArray(data) ? data : []);
        } else {
          setPosts([]);
        }
      } catch (e) {
        console.error('Failed to load gallery', e);
        setPosts([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const safePosts = Array.isArray(posts) ? posts : [];
    let list = [...safePosts];
    if (activeTab !== 'all') list = list.filter(p => p && p.category === activeTab);
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(p => p && p.title?.toLowerCase().includes(q));
    }
    return list;
  }, [posts, activeTab, searchTerm]);

  return (
    <div
      className="min-h-screen pt-[72px] bg-[#F8FAFC]"
      style={{ fontFamily: 'var(--font-manrope, Inter), sans-serif' }}
    >
      {/* ═══ HERO ═══════════════════════════════════════════════════════════════ */}
      <section className="bg-linear-to-br from-[#EAF1FF] via-[#F0F6FF] to-[#F8FAFC] px-6 md:px-16 pt-14 pb-10 overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* LEFT: text */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white border border-brand-200 rounded-full shadow-sm">
              <span className="material-symbols-outlined text-[16px] text-brand-dark">photo_library</span>
              <span className="text-[11px] font-black uppercase tracking-[0.18em] text-brand-dark">Visual Tour</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-[#0D304D] leading-tight">
              {brand.short} Gallery
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed max-w-md">
              Explore visual highlights from our state-of-the-art labs,
              production processes, and corporate breakthroughs.
            </p>
          </div>

          {/* RIGHT: molecule ornament */}
          <div className="relative hidden lg:flex items-center justify-center h-52 select-none">
            <img
              src="/assets/about_molecule_right.png"
              alt=""
              className="absolute right-0 top-0 w-64 h-auto opacity-95 animate-about-mol-right"
              style={{ filter: 'drop-shadow(0 0 20px rgba(59,130,246,0.25))' }}
            />
            <img
              src="/assets/about_molecule_top.png"
              alt=""
              className="absolute left-8 bottom-4 w-24 h-auto opacity-80 animate-about-mol-top"
            />
            <img
              src="/assets/about_dna_bg.png"
              alt=""
              className="w-full h-full object-contain opacity-30 animate-about-mol-left"
            />
          </div>
        </div>
      </section>

      {/* ═══ FILTER + SEARCH ════════════════════════════════════════════════════ */}
      <section className="px-6 md:px-16 py-5 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto bg-white border border-[#E2E8F0] rounded-2xl px-4 py-3 flex flex-wrap items-center gap-2 shadow-sm">
          {/* tabs */}
          <div className="flex items-center gap-1 flex-wrap flex-1">
            {CATEGORIES.map(cat => (
              <button
                key={cat.key}
                onClick={() => setActiveTab(cat.key)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
                  activeTab === cat.key
                    ? 'bg-secondary text-white shadow-sm'
                    : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-secondary'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">{cat.icon}</span>
                {cat.label}
              </button>
            ))}
          </div>

          <div className="hidden md:block w-px h-7 bg-[#E2E8F0]" />

          {/* search */}
          <div className="relative w-full md:w-56">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[16px] text-[#94A3B8]">search</span>
            <input
              type="text"
              placeholder="Search gallery..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-brand-200 focus:border-secondary outline-none transition-all"
            />
          </div>
        </div>
      </section>

      {/* ═══ GRID ═══════════════════════════════════════════════════════════════ */}
      <section className="px-6 md:px-16 pb-10">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1,2,3,4,5,6,7,8].map(n => <SkeletonCard key={n} />)}
            </div>
          ) : filtered.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filtered.map(post => (
                <GalleryCard key={post.id} post={post} onClick={() => setLightbox(post)} />
              ))}
            </div>
          ) : (
            <div className="py-20 text-center border border-dashed border-brand-200 rounded-3xl bg-white">
              <span className="material-symbols-outlined text-5xl text-brand-200 block mb-3">photo_camera</span>
              <p className="text-sm text-[#64748B]">
                {searchTerm || activeTab !== 'all'
                  ? 'No gallery items match your filter. Try a different category.'
                  : 'The gallery is currently being curated. Check back soon!'}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ═══ LIGHTBOX ═══════════════════════════════════════════════════════════ */}
      {lightbox && <Lightbox post={lightbox} onClose={() => setLightbox(null)} />}
    </div>
  );
};

export default Gallery;
