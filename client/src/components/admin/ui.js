'use client';

import { useState } from 'react';

/** Shared look of the newer admin screens. */
export const inputCls = 'w-full px-4 py-2.5 bg-white border border-[#8A949E] rounded-xl focus:outline-none focus:border-secondary focus:ring-3 focus:ring-secondary/20 text-sm';
export const primaryBtn = 'btn min-h-0! py-2.5! px-5! text-sm!';
export const plainBtn = 'btn-quiet min-h-0! py-2.5! px-5! text-sm!';

export const Field = ({ label, children }) => (
  <label className="block text-xs font-semibold text-muted">
    {label}
    <span className="block mt-1.5 font-normal">{children}</span>
  </label>
);

export const Card = ({ title, children }) => (
  <section className="min-w-0 border-t border-line pt-6 pb-4 first:border-0 first:pt-0">
    {title && <h2 className="title-sm text-2xl text-ink mb-5">{title}</h2>}
    {children}
  </section>
);

/** rows = undefined or null while loading. row(item) returns the cells in the order of head. */
/** Draws 100 rows at a time: thousands at once make a phone stand still. limit = the most rows the server sends. */
export const Table = ({ rows, head, row, empty, limit }) => {
  const [shown, setShown] = useState(100);
  if (!rows) return <p className="text-sm text-muted">Loading...</p>;
  if (rows.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="text-xs text-muted bg-background"><tr>{head.map((h, i) => <th key={i} className="py-2.5 px-3 font-semibold whitespace-nowrap first:rounded-l-full first:pl-5 last:rounded-r-full">{h}</th>)}</tr></thead>
        <tbody>
          {rows.slice(0, shown).map((item) => <tr key={item.id} className="border-b border-line last:border-0 hover:bg-background/60">{row(item).map((cell, i) => <td key={i} className="py-3.5 px-3 first:pl-5">{cell}</td>)}</tr>)}
        </tbody>
      </table>
      {rows.length > shown && <button type="button" className={`${plainBtn} mt-4`} onClick={() => setShown(shown + 200)}>Show more ({rows.length - shown} left)</button>}
      {limit && rows.length >= limit && <p className="text-xs text-muted mt-4">Only the newest {limit} are shown. Choose a shorter period or search to see the others.</p>}
    </div>
  );
};

/** notice = { ok: boolean, text: string } | null */
export const Notice = ({ notice }) => notice && (
  <div role="status" className={`p-4 rounded-xl border text-sm ${notice.ok ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
    {notice.text}
  </div>
);
