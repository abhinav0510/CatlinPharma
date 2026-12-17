"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { fetchApi } from '../../../utils/api';
import Render from '../../../components/three/Render';
import PageHero from '../../../components/site/PageHero';
import { useSettings } from '../../../hooks/useSettings';

/* ─── Category config ───────────────────────────────────────────────────────── */
const CATEGORIES = [
  { key: 'all',                   label: 'All',                   icon: 'home_storage' },
  { key: 'Research & Innovation', label: 'Research & Innovation', icon: 'biotech' },
  { key: 'Company News',          label: 'Company News',          icon: 'corporate_fare' },
  { key: 'Science & Health',      label: 'Science & Health',      icon: 'ecg_heart' },
  { key: 'Resources',             label: 'Resources',             icon: 'menu_book' },
];

const SORT_OPTIONS = ['Newest First', 'Oldest First', 'A–Z', 'Z–A'];

const PAGE_SIZE = 6;

/* ─── Helpers ───────────────────────────────────────────────────────────────── */
const formatDate = (ds) => {
  if (!ds) return '';
  return new Date(ds).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
};

/* ─── Skeleton card ─────────────────────────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="bg-white rounded-3xl overflow-hidden border border-line animate-pulse">
    <div className="h-52 bg-line" />
    <div className="p-6 space-y-3">
      <div className="h-3 bg-line rounded w-1/3" />
      <div className="h-5 bg-line rounded w-3/4" />
      <div className="h-3 bg-line rounded w-full" />
      <div className="h-3 bg-line rounded w-5/6" />
    </div>
  </div>
);

/* ─── Blog Card ─────────────────────────────────────────────────────────────── */
const BlogCard = ({ blog }) => {
  return (
    <article className="board overflow-hidden flex flex-col group">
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
          <div className="w-full h-full bg-foil grid place-items-center"><Render name="news" className="h-full" /></div>
        )}

      </div>

      {/* Content */}
      <div className="p-6 flex flex-col flex-1">
        {/* Date */}
        <p className="print text-sm text-muted mb-2">{[formatDate(blog.createdAt), blog.category].filter(Boolean).join(', ')}</p>

        {/* Title */}
        <h2 className="title-sm text-xl text-ink mb-2 line-clamp-2 group-hover:text-secondary transition-colors">
          <Link href={`/blogs/${blog.slug}`}>{blog.title}</Link>
        </h2>

        {/* Excerpt */}
        <p className="text-muted line-clamp-3 leading-relaxed flex-1 mb-5">
          {blog.shortDescription}
        </p>

        {/* Read More */}
        <Link
          href={`/blogs/${blog.slug}`}
          className="inline-flex items-center gap-1 font-semibold text-secondary hover:underline mt-auto w-fit"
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
      className="min-h-screen"
      
    >
      {/* ═══ HERO HEADER ════════════════════════════════════════════════════════ */}
      <PageHero title="News" text={`Announcements, product news and articles from ${brand.name}.`} render="news" />

      {/* ═══ FILTER + SEARCH BAR ════════════════════════════════════════════════ */}
      <section className="px-5 md:px-10 py-6 bg-background">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-3 pt-6">
          {/* Category tabs */}
          <div className="flex items-center gap-1 flex-wrap flex-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                onClick={() => handleCategoryChange(cat.key)}
                className={`px-4 py-2.5 rounded-lg font-semibold transition-colors ${
                  activeTab === cat.key
                    ? 'bg-secondary text-white'
                    : 'text-muted hover:bg-foil hover:text-ink'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Divider */}

          {/* Search input */}
          <div className="relative w-full md:w-60">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-xl text-muted z-10">search</span>
            <input
              type="text"
              placeholder="Search articles..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="field pl-10!"
            />
          </div>
        </div>
      </section>

      {/* ═══ RESULTS META ═══════════════════════════════════════════════════════ */}
      <section className="px-5 md:px-10 pb-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p className="text-sm font-bold text-ink">
            <span className="text-secondary">{filtered.length}</span> Article{filtered.length !== 1 ? 's' : ''} available
          </p>
          {/* Sort */}
          <div className="relative">
            <select
              value={sortOrder}
              onChange={handleSortChange}
              className="pl-3 pr-8 py-2 text-xs font-bold text-muted bg-white border border-line rounded-xl appearance-none focus:ring-2 focus:ring-brand-200 focus:border-secondary outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map(o => <option key={o}>{o}</option>)}
            </select>
            <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-[16px] text-muted pointer-events-none">expand_more</span>
          </div>
        </div>
      </section>

      {/* ═══ CARDS GRID ═════════════════════════════════════════════════════════ */}
      <section className="px-5 md:px-10 pb-8">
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
            <p className="py-12 text-lg text-muted">{blogs.length ? 'No article matches. Try another word or category.' : 'Our first articles will appear here.'}</p>
          )}
        </div>
      </section>

      {/* ═══ VIEW ALL / LOAD MORE BUTTON ════════════════════════════════════════ */}
      {!loading && hasMore && (
        <section className="px-5 md:px-10 pb-20 flex justify-center">
          <button
            onClick={() => setPage(p => p + 1)}
            className="btn-quiet"
          >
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
