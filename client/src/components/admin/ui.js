'use client';

import { useState } from 'react';

/** Shared look of the newer admin screens. */
export const inputCls = 'w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary text-sm';
export const primaryBtn = 'bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors';
export const plainBtn = 'border border-[#CBD5E1] hover:bg-[#FAFBFD] text-[#334155] font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors';

export const Field = ({ label, children }) => (
  <label className="block text-xs font-semibold text-[#475569]">
    {label}
    <span className="block mt-1.5 font-normal">{children}</span>
  </label>
);

export const Card = ({ title, children }) => (
  <section className="min-w-0 bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-6 shadow-sm">
    {title && <h2 className="text-lg font-bold text-[#0F172A] mb-4">{title}</h2>}
    {children}
  </section>
);

/** rows = undefined or null while loading. row(item) returns the cells in the order of head. */
/** Draws 100 rows at a time: thousands at once make a phone stand still. limit = the most rows the server sends. */
export const Table = ({ rows, head, row, empty, limit }) => {
  const [shown, setShown] = useState(100);
  if (!rows) return <p className="text-sm text-[#64748B]">Loading...</p>;
  if (rows.length === 0) return <p className="text-sm text-[#64748B]">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="text-xs text-[#64748B]"><tr>{head.map((h, i) => <th key={i} className="py-2 pr-4 whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody>
          {rows.slice(0, shown).map((item) => <tr key={item.id} className="border-t border-[#E2E8F0]">{row(item).map((cell, i) => <td key={i} className="py-3 pr-4">{cell}</td>)}</tr>)}
        </tbody>
      </table>
      {rows.length > shown && <button type="button" className={`${plainBtn} mt-4`} onClick={() => setShown(shown + 200)}>Show more ({rows.length - shown} left)</button>}
      {limit && rows.length >= limit && <p className="text-xs text-[#64748B] mt-4">Only the newest {limit} are shown. Choose a shorter period or search to see the others.</p>}
    </div>
  );
};

/** notice = { ok: boolean, text: string } | null */
export const Notice = ({ notice }) => notice && (
  <div role="status" className={`p-4 rounded-xl border text-sm ${notice.ok ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
    {notice.text}
  </div>
);
