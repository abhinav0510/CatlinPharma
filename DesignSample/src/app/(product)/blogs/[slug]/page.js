"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { fetchApi } from '../../../../utils/api';

const BlogDetail = ({ params }) => {
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadBlogData = async () => {
      try {
        const p = await Promise.resolve(params);
        if (p?.slug) {
          const response = await fetchApi(`/api/blogs/slug/${p.slug}`);
          if (response.ok && isMounted) {
            const data = await response.json();
            setBlog(data);
          } else if (isMounted) {
            setError(true);
          }
        } else if (isMounted) {
          setError(true);
        }
      } catch (err) {
        console.error('Failed to load blog', err);
        if (isMounted) setError(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadBlogData();
    return () => {
      isMounted = false;
    };
  }, [params]);

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex-grow pt-[120px] pb-xl px-margin-mobile md:px-margin-desktop max-w-4xl mx-auto w-full flex flex-col gap-6 animate-pulse">
        <div className="h-6 bg-surface-container rounded w-24 mb-4" />
        <div className="h-12 bg-surface-container rounded w-3/4 mb-4" />
        <div className="h-6 bg-surface-container rounded w-1/3 mb-8" />
        <div className="h-96 bg-surface-container rounded-2xl w-full mb-8" />
        <div className="h-4 bg-surface-container rounded w-full mb-3" />
        <div className="h-4 bg-surface-container rounded w-5/6 mb-3" />
        <div className="h-4 bg-surface-container rounded w-4/5 mb-3" />
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="flex-grow pt-[120px] pb-xl px-margin-mobile md:px-margin-desktop max-w-4xl mx-auto w-full text-center py-24">
        <span className="material-symbols-outlined text-6xl text-error mb-4">error</span>
        <h1 className="font-headline-lg text-headline-lg text-primary mb-4 font-bold">Article Not Found</h1>
        <p className="font-body-lg text-on-surface-variant mb-8">We could not find the blog post you are looking for.</p>
        <Link href="/blogs" className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/95 transition-colors font-label-md">
          Back to Blogs
        </Link>
      </div>
    );
  }

  return (
    <main className="flex-grow pt-[120px] pb-xl px-margin-mobile md:px-margin-desktop max-w-4xl mx-auto w-full">
      <style dangerouslySetInnerHTML={{ __html: `
        .blog-rich-content a {
          color: #0A6EBD;
          text-decoration: underline;
          font-weight: 500;
          transition: color 0.2s ease-in-out;
        }
        .blog-rich-content a:hover {
          color: #0B845C;
        }
        .blog-rich-content p {
          margin-bottom: 1.25rem;
          line-height: 1.75;
        }
        .blog-rich-content strong, .blog-rich-content b {
          font-weight: 700;
          color: #1F2937;
        }
        .blog-rich-content em, .blog-rich-content i {
          font-style: italic;
        }
        .blog-rich-content u {
          text-decoration: underline;
        }
        .blog-rich-content ul {
          list-style-type: disc;
          padding-left: 1.75rem;
          margin-bottom: 1.25rem;
          margin-top: 0.5rem;
        }
        .blog-rich-content ol {
          list-style-type: decimal;
          padding-left: 1.75rem;
          margin-bottom: 1.25rem;
          margin-top: 0.5rem;
        }
        .blog-rich-content li {
          margin-bottom: 0.5rem;
        }
        .blog-rich-content blockquote {
          border-left: 4px solid #0B845C;
          padding-left: 1rem;
          font-style: italic;
          color: #4B5563;
          margin: 1.5rem 0;
        }
      `}} />

      <div className="mb-6 flex items-center gap-2">
        <Link href="/blogs" className="text-secondary font-label-md text-sm hover:text-secondary/80 flex items-center gap-1">
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          Back to Blogs
        </Link>
      </div>

      <article className="glass-panel bg-white/50 backdrop-blur-md p-6 md:p-10 rounded-3xl border border-outline-variant/30 shadow-sm">
        <div className="flex items-center gap-2 mb-4 text-caption text-on-surface-variant font-medium">
          <span className="material-symbols-outlined text-sm text-primary">calendar_month</span>
          {formatDate(blog.createdAt)}
        </div>

        <h1 className="font-display-lg-mobile md:font-display-lg text-primary mb-6 leading-tight">
          {blog.title}
        </h1>

        <div className="border-l-4 border-secondary pl-4 py-1 mb-8 text-on-surface-variant font-body-lg italic bg-surface-container-lowest/40 rounded-r-lg">
          {blog.shortDescription}
        </div>

        {blog.imageUrl && (
          <div className="mb-8 rounded-2xl overflow-hidden border border-outline-variant/30 bg-surface-container-low max-h-[460px] flex items-center justify-center">
            {blog.imageLink ? (
              <a 
                href={blog.imageLink} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="block w-full h-full relative group cursor-pointer"
                title="Click photo to open external link"
              >
                <img 
                  src={`${blog.imageUrl}`} 
                  alt={blog.title} 
                  className="w-full h-full object-cover max-h-[460px] group-hover:brightness-95 transition-all duration-300" 
                />
                <div className="absolute bottom-4 right-4 bg-black/70 text-white px-3 py-1.5 rounded-full font-label-md text-xs flex items-center gap-1.5 shadow-md">
                  <span className="material-symbols-outlined text-sm">open_in_new</span>
                  Visit Link
                </div>
              </a>
            ) : (
              <img 
                src={`${blog.imageUrl}`} 
                alt={blog.title} 
                className="w-full h-full object-cover max-h-[460px]" 
              />
            )}
          </div>
        )}

        <div 
          className="blog-rich-content font-body-lg text-on-surface-variant leading-relaxed text-base md:text-lg"
          dangerouslySetInnerHTML={{ __html: blog.content || '' }}
        />
      </article>
    </main>
  );
};

export default BlogDetail;
