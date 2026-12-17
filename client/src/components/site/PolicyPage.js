"use client";

import { useSettings } from '../../hooks/useSettings';

/** A legal page: text from Settings when the company has written one, otherwise the built-in draft. */
export default function PolicyPage({ title, settingKey, children }) {
  const { settings, loading, brand } = useSettings();
  if (loading) return <div className="min-h-[60vh]" />;
  const custom = settings[settingKey]?.trim();

  return (
    <main className="max-w-3xl mx-auto px-5 pt-32 pb-20">
      <h1 className="title text-4xl md:text-6xl text-ink mb-10">{title}</h1>
      {custom
        ? <div className="rich-text text-muted" dangerouslySetInnerHTML={{ __html: custom }} />
        : <div className="rich-text text-muted">{children({ settings, brand })}</div>}
    </main>
  );
}
