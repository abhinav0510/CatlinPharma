"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { fetchApi } from '../../../utils/api';
import { useSettings } from '../../../hooks/useSettings';

/* ─── Category config ───────────────────────────────────────────────────────── */
const CATEGORIES = [
  { key: 'all',                   label: 'All',                   icon: 'home_storage' },
  { key: 'Research & Innovation', label: 'Research & Innovation', icon: 'biotech' },
  { key: 'Company News',          label: 'Company News',          icon: 'corporate_fare' },
  { key: 'Science & Health',      label: 'Science & Health',      icon: 'ecg_heart' },
  { key: 'Resources',             label: 'Resources',             icon: 'menu_book' },
];

const CATEGORY_BADGE = {
  'Research & Innovation': { bg: 'var(--color-brand-dark)', label: 'Research & Innovation', icon: 'biotech' },
  'Company News':          { bg: '#059669', label: 'Company News',          icon: 'corporate_fare' },
  'Science & Health':      { bg: '#7C3AED', label: 'Science & Health',      icon: 'ecg_heart' },
  'Resources':             { bg: '#D97706', label: 'Resources',             icon: 'menu_book' },
};

const SORT_OPTIONS = ['Newest First', 'Oldest First', 'A–Z', 'Z–A'];

const PAGE_SIZE = 6;

/* ─── Helpers ───────────────────────────────────────────────────────────────── */
const formatDate = (ds) => {
  if (!ds) return '';
  return new Date(ds).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
};

/* ─── Skeleton card ─────────────────────────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="bg-white rounded-3xl overflow-hidden border border-[#E2E8F0] animate-pulse">
    <div className="h-52 bg-[#E2E8F0]" />
    <div className="p-6 space-y-3">
      <div className="h-3 bg-[#E2E8F0] rounded w-1/3" />
      <div className="h-5 bg-[#E2E8F0] rounded w-3/4" />
      <div className="h-3 bg-[#E2E8F0] rounded w-full" />
      <div className="h-3 bg-[#E2E8F0] rounded w-5/6" />
    </div>
  </div>
);

/* ─── Blog Card ─────────────────────────────────────────────────────────────── */
const BlogCard = ({ blog }) => {
  const badge = CATEGORY_BADGE[blog.category] || { bg: 'var(--color-brand-dark)', label: blog.category || 'Article', icon: 'article' };

  return (
    <article className="bg-white border border-[#E2E8F0] rounded-3xl overflow-hidden flex flex-col hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group">
      {/* Image */}
      <div className="relative h-52 overflow-hidden bg-primary-container shrink-0">
        {blog.imageUrl ? (
          blog.imageLink ? (
            <a href={blog.imageLink} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
              <img src={blog.imageUrl} alt={blog.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </a>
          ) : (
            <Link href={`/blogs/${blog.slug}`} className="block w-full h-full">
              <img src={blog.imageUrl} alt={blog.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </Link>
          )
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-brand-300">
            <span className="material-symbols-outlined text-5xl">article</span>
            <span className="text-xs font-bold mt-1 text-brand">Article</span>
          </div>
        )}

        {/* Category badge overlay */}
        <div
          className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-white text-[10px] font-black uppercase tracking-wider shadow-md"
          style={{ background: badge.bg }}
        >
          <span className="material-symbols-outlined text-[11px]">{badge.icon}</span>
          {badge.label}
        </div>
      </div>

      {/* Content */}
      <div className="p-6 flex flex-col flex-1">
        {/* Date */}
        <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] font-bold mb-3">
          <span className="material-symbols-outlined text-[13px] text-[#94A3B8]">calendar_month</span>
          {formatDate(blog.createdAt)}
        </div>

        {/* Title */}
        <h2 className="text-base font-black text-[#0F172A] mb-2 line-clamp-2 leading-snug group-hover:text-secondary transition-colors">
          <Link href={`/blogs/${blog.slug}`}>{blog.title}</Link>
        </h2>

        {/* Excerpt */}
        <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed flex-1 mb-5">
          {blog.shortDescription}
        </p>

        {/* Read More */}
        <Link
          href={`/blogs/${blog.slug}`}
          className="inline-flex items-center gap-1 text-xs font-black text-brand-dark hover:underline mt-auto w-fit"
        >
          Read More
          <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
        </Link>
      </div>
    </article>
  );
};

/* ─── Page ──────────────────────────────────────────────────────────────────── */
const Blogs = () => {
  const { brand } = useSettings();
  const [blogs, setBlogs]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab]   = useState('all');
  const [sortOrder, setSortOrder]   = useState('Newest First');
  const [page, setPage]             = useState(1);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await fetchApi('/api/blogs');
        if (res.ok) {
          const data = await res.json();
          setBlogs(Array.isArray(data) ? data : []);
        } else {
          setBlogs([]);
        }
      } catch (e) {
        console.error('Failed to load blogs', e);
        setBlogs([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Remove effect for setPage to avoid cascading renders
  const handleCategoryChange = (key) => {
    setActiveTab(key);
    setPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };

  const handleSortChange = (e) => {
    setSortOrder(e.target.value);
    setPage(1);
  };

  const filtered = useMemo(() => {
    const safeBlogs = Array.isArray(blogs) ? blogs : [];
    let list = [...safeBlogs];

    // category filter
    if (activeTab !== 'all') list = list.filter(b => b && b.category === activeTab);

    // search
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(b =>
        b &&
        ((b.title || '').toLowerCase().includes(q) ||
        (b.shortDescription || '').toLowerCase().includes(q))
      );
    }

    // sort
    list.sort((a, b) => {
      if (!a || !b) return 0;
      if (sortOrder === 'Newest First') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      if (sortOrder === 'Oldest First') return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      if (sortOrder === 'A–Z') return (a.title || '').localeCompare(b.title || '');
      if (sortOrder === 'Z–A') return (b.title || '').localeCompare(a.title || '');
      return 0;
    });

    return list;
  }, [blogs, activeTab, searchTerm, sortOrder]);

  const visible   = filtered.slice(0, page * PAGE_SIZE);
  const hasMore   = visible.length < filtered.length;

  return (
    <div
      className="min-h-screen pt-18 bg-[#F8FAFC]"
      style={{ fontFamily: 'var(--font-manrope, Inter), sans-serif' }}
    >
      {/* ═══ HERO HEADER ════════════════════════════════════════════════════════ */}
      <section className="bg-linear-to-br from-[#EAF1FF] via-[#F0F6FF] to-[#F8FAFC] px-6 md:px-16 pt-16 pb-12 overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">

          {/* ── LEFT: text ── */}
          <div className="space-y-4">
            {/* badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white border border-brand-200 rounded-full shadow-sm">
              <span className="material-symbols-outlined text-[16px] text-brand-dark">article</span>
              <span className="text-[11px] font-black uppercase tracking-[0.18em] text-brand-dark">Blogs &amp; Insights</span>
            </div>

            <h1 className="text-4xl md:text-5xl font-black text-[#0D304D] leading-tight">
              Blogs &amp; Insights
            </h1>
            <p className="text-sm font-bold text-brand">Latest from {brand.name}.</p>
            <p className="text-sm text-[#475569] leading-relaxed max-w-md">
              Explore our latest publications, scientific updates, corporate news, and resources
              exploring molecular precision and breakthroughs.
            </p>
          </div>

          {/* ── RIGHT: 3-D DNA asset ── */}
          <div className="relative hidden lg:flex items-center justify-center h-64 select-none">
            <img
              src="/assets/about_dna_bg.png"
              alt=""
              className="absolute inset-0 w-full h-full object-contain opacity-95 animate-about-mol-left"
              style={{ filter: 'drop-shadow(0 0 24px rgba(59,130,246,0.22))' }}
            />
            <img
              src="/assets/about_molecule_right.png"
              alt=""
              className="absolute bottom-4 right-4 w-20 h-auto opacity-90 animate-about-mol-right"
            />
            <img
              src="/assets/about_molecule_top.png"
              alt=""
              className="absolute top-4 left-12 w-16 h-auto opacity-85 animate-about-mol-top"
            />
          </div>

        </div>
      </section>

      {/* ═══ FILTER + SEARCH BAR ════════════════════════════════════════════════ */}
      <section className="px-6 md:px-16 py-6 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto bg-white border border-[#E2E8F0] rounded-2xl px-4 py-3 flex flex-wrap items-center gap-2 shadow-sm">
          {/* Category tabs */}
          <div className="flex items-center gap-1 flex-wrap flex-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                onClick={() => handleCategoryChange(cat.key)}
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

          {/* Divider */}
          <div className="hidden md:block w-px h-7 bg-[#E2E8F0]" />

          {/* Search input */}
          <div className="relative w-full md:w-60">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[16px] text-[#94A3B8]">search</span>
            <input
              type="text"
              placeholder="Search articles..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full pl-9 pr-4 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-brand-200 focus:border-secondary outline-none transition-all"
            />
          </div>
        </div>
      </section>

      {/* ═══ RESULTS META ═══════════════════════════════════════════════════════ */}
      <section className="px-6 md:px-16 pb-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p className="text-sm font-bold text-[#0F172A]">
            <span className="text-secondary">{filtered.length}</span> Article{filtered.length !== 1 ? 's' : ''} available
          </p>
          {/* Sort */}
          <div className="relative">
            <select
              value={sortOrder}
              onChange={handleSortChange}
              className="pl-3 pr-8 py-2 text-xs font-bold text-[#374151] bg-white border border-[#E2E8F0] rounded-xl appearance-none focus:ring-2 focus:ring-brand-200 focus:border-secondary outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map(o => <option key={o}>{o}</option>)}
            </select>
            <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[16px] text-[#94A3B8] pointer-events-none">expand_more</span>
          </div>
        </div>
      </section>

      {/* ═══ CARDS GRID ═════════════════════════════════════════════════════════ */}
      <section className="px-6 md:px-16 pb-8">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map(n => <SkeletonCard key={n} />)}
            </div>
          ) : visible.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {visible.map(blog => <BlogCard key={blog.id} blog={blog} />)}
            </div>
          ) : (
            <div className="py-20 text-center border border-dashed border-brand-200 rounded-3xl bg-white">
              <span className="material-symbols-outlined text-5xl text-brand-200 block mb-3">find_in_page</span>
              <p className="text-sm text-[#64748B]">No articles found. Try a different search or category.</p>
            </div>
          )}
        </div>
      </section>

      {/* ═══ VIEW ALL / LOAD MORE BUTTON ════════════════════════════════════════ */}
      {!loading && hasMore && (
        <section className="px-6 md:px-16 pb-20 flex justify-center">
          <button
            onClick={() => setPage(p => p + 1)}
            className="inline-flex items-center gap-2 px-8 py-3 bg-white border border-brand-200 rounded-full text-sm font-black text-secondary hover:bg-brand-50 transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px]">format_list_bulleted</span>
            Show more articles
          </button>
        </section>
      )}

      {/* bottom padding if no more */}
      {!hasMore && <div className="pb-20" />}
    </div>
  );
};

export default Blogs;
