"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import BrandLogo from '../../../components/site/BrandLogo';
import { Tilt } from '../../../components/site/PageHero';
import Render from '../../../components/three/Render';
import { fetchApi } from '../../../utils/api';
import { useSettings } from '../../../hooks/useSettings';

export default function AdminLogin() {
  const { brand } = useSettings();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (localStorage.getItem('token')) router.push('/admin/dashboard');
  }, [router]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setLoading(true);
    setError('');
    try {
      const response = await fetchApi('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: data.get('email'), password: data.get('password') }) });
      const result = await response.json().catch(() => ({}));
      if (response.ok) {
        localStorage.setItem('token', result.accessToken);
        router.push('/admin/dashboard');
      } else {
        setError(result.error || 'Sign-in failed. Please try again.');
      }
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen grid lg:grid-cols-[1fr_1.15fr] bg-board text-ink">
      <div className="flex flex-col px-6 sm:px-12 lg:px-16 py-10">
        <Link href="/" className="flex items-center gap-3 w-fit">
          <BrandLogo brand={brand} className="h-10" />
          <span className="title-sm text-2xl">{brand.name}</span>
        </Link>
        <div className="my-auto py-12 w-full max-w-md">
          <h1 className="title text-7xl md:text-8xl">Sign in</h1>
          <form onSubmit={handleLogin} className="mt-10 space-y-5">
            {error && <p role="alert" className="bg-red-50 text-red-800 p-4 rounded-xl text-sm font-semibold">{error}</p>}
            <label className="block font-semibold">E-mail
              <input name="email" type="email" required autoComplete="username" className="field mt-2 font-normal" />
            </label>
            <label className="block font-semibold">Password
              <span className="relative block mt-2">
                <input name="password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" className="field font-normal pr-12!" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 text-muted hover:text-ink">
                  <span className="material-symbols-outlined block text-xl">{showPassword ? 'visibility_off' : 'visibility'}</span>
                </button>
              </span>
            </label>
            <button type="submit" disabled={loading} className="btn w-full">{loading ? 'Signing in...' : 'Sign in'}</button>
          </form>
          <p className="mt-6 text-sm text-muted">No access or forgotten password? Ask your administrator.</p>
        </div>
      </div>
      <div className="max-lg:hidden bg-brand relative overflow-hidden grid place-items-center">
        <span aria-hidden="true" className="absolute disc bg-white w-[56vw] -right-[12vw] top-1/2 -translate-y-1/2" />
        <Tilt className="w-full max-w-2xl"><Render name="login" priority className="max-h-[94vh] mx-auto" /></Tilt>
      </div>
    </main>
  );
}
