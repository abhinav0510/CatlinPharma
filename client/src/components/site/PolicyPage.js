"use client";

import { useSettings } from '../../hooks/useSettings';

/** A legal page: text from Settings when the company has written one, otherwise the built-in draft. */
export default function PolicyPage({ title, settingKey, children }) {
  const { settings, loading, brand } = useSettings();
  if (loading) return <div className="min-h-[60vh]" />;
  const custom = settings[settingKey]?.trim();

  return (
    <main className="max-w-3xl mx-auto px-6 pt-28 pb-14">
      <h1 className="text-3xl md:text-4xl font-extrabold text-[#0F172A] mb-8">{title}</h1>
      {custom
        ? <div className="rich-text text-[#334155]" dangerouslySetInnerHTML={{ __html: custom }} />
        : <div className="rich-text text-[#334155]">{children({ settings, brand })}</div>}
    </main>
  );
}
