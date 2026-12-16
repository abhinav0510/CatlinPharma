"use client";

import BrandLogo from '../../../components/site/BrandLogo';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { fetchApi } from '../../../utils/api';
import { useSettings } from '../../../hooks/useSettings';

export default function AdminLogin() {
  const { brand } = useSettings();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // If token exists, direct to dashboard
    if (localStorage.getItem('token')) {
      router.push('/admin/dashboard');
    }
  }, [router]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetchApi('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('token', data.accessToken);
        router.push('/admin/dashboard');
      } else {
        const data = await response.json().catch(() => ({}));
        setError(data.error || 'Sign-in failed. Please try again.');
      }
    } catch (err) {
      setError('Connection error. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-linear-to-br from-[#E0F2FE] via-[#F0F9FF] to-[#FAFBFD] p-4 md:p-6 relative overflow-hidden font-body-md text-[#1E293B]">
      {/* Background Decorative Blur Orbs */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#7DD3FC]/30 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#38BDF8]/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-1/2 right-10 w-64 h-64 bg-[#A7F3D0]/20 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main Login Card */}
      <div className="w-full max-w-112 relative z-10 bg-white/85 backdrop-blur-xl border border-white/80 rounded-3xl p-8 md:p-10 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
        {/* Header with logo */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="mb-4 inline-flex items-center justify-center group hover:scale-105 transition-transform duration-300">
            <BrandLogo brand={brand} className="h-12 md:h-14" />
          </div>
          
          <div className="flex items-center gap-2 mb-1">
            <span className="font-extrabold text-2xl md:text-3xl text-[#0F172A] tracking-tight" style={{ fontFamily: 'var(--font-manrope), sans-serif' }}>
              {brand.short}
            </span>
            <span className="bg-linear-to-r from-[#0284C7] to-[#0369A1] text-white text-xs font-bold px-2.5 py-0.5 rounded-md uppercase tracking-wider shadow-xs">
              CMS
            </span>
          </div>

          <p className="text-[10px] md:text-[11px] font-bold text-[#64748B] tracking-[0.25em] uppercase mb-2">
            BUSINESS MANAGEMENT
          </p>

          <p className="text-[#64748B] text-xs md:text-sm">
            Sign in to manage portal content & data
          </p>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="bg-red-50/90 border border-red-200/90 text-red-600 px-4 py-3 rounded-2xl mb-6 text-xs md:text-sm flex items-center gap-2.5 shadow-xs">
            <span className="material-symbols-outlined text-lg shrink-0 text-red-500">error</span>
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">
              Email Address
            </label>
            <div className="relative">
              <span className="material-symbols-outlined text-slate-400 text-lg absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                mail
              </span>
              <input
                type="email"
                placeholder="you@company.com"
                autoComplete="username"
                className="w-full pl-11 pr-4 py-3 bg-white/90 border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all text-sm text-[#0F172A] placeholder:text-slate-400"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#475569] uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <span className="material-symbols-outlined text-slate-400 text-lg absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                lock
              </span>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                className="w-full pl-11 pr-11 py-3 bg-white/90 border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all text-sm text-[#0F172A] placeholder:text-slate-400"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <span className="material-symbols-outlined text-lg">
                  {showPassword ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-linear-to-r from-[#0284C7] via-[#0369A1] to-secondary hover:opacity-95 text-white py-3.5 rounded-xl font-bold tracking-wide transition-all shadow-md shadow-sky-500/20 hover:shadow-lg hover:shadow-sky-500/30 hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 mt-2 disabled:opacity-50 cursor-pointer text-sm"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <>
                <span className="material-symbols-outlined text-lg">login</span>
                Sign In to CMS
              </>
            )}
          </button>
        </form>

        {/* Back Link */}
        <div className="mt-8 pt-6 border-t border-slate-100 flex justify-center">
          <Link
            href="/"
            className="text-xs font-semibold text-slate-500 hover:text-[#0284C7] flex items-center gap-1.5 transition-colors group"
          >
            <span className="material-symbols-outlined text-base group-hover:-translate-x-0.5 transition-transform">
              arrow_back
            </span>
            Back to the website
          </Link>
        </div>
      </div>
    </div>
  );
}
