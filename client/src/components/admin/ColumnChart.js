"use client";

import { useState } from 'react';

/** Two checked colours (contrast and colour blindness) that do not change with the customer's theme. */
const COLORS = ['#2a78d6', '#eb6834'];
const HEIGHT = 180;

/** rows: [{ id, label, values: [a, b] }], names: ['A', 'B']. The same figures should also be shown in a table. */
export default function ColumnChart({ rows, names, format }) {
  const [active, setActive] = useState(null);
  const top = Math.max(1, ...rows.flatMap((r) => r.values.map(Number)));
  const shown = rows.find((r) => r.id === active);
  return (
    <figure>
      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#475569] mb-3 min-h-5">
        {names.map((n, i) => <span key={n} className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: COLORS[i] }} />{n}{shown && <strong className="text-[#0F172A]">{format(shown.values[i])}</strong>}</span>)}
        {shown && <span>{shown.label}</span>}
      </figcaption>
      <div className="relative overflow-x-auto">
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-[#E2E8F0] text-[10px] text-[#64748B]">{format(top)}</div>
        <div className="flex items-end gap-2 border-b border-[#CBD5E1] pt-4" style={{ height: HEIGHT }}>
          {rows.map((r) => (
            <button key={r.id} type="button" onMouseEnter={() => setActive(r.id)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(r.id)} onBlur={() => setActive(null)}
              aria-label={`${r.label}: ${names.map((n, i) => `${n} ${format(r.values[i])}`).join(', ')}`}
              className={`flex-1 min-w-8 h-full flex items-end justify-center gap-0.5 rounded-t ${active === r.id ? 'bg-[#F1F5F9]' : ''}`}>
              {r.values.map((v, i) => <span key={names[i]} className="w-full max-w-5 rounded-t" style={{ height: `${(Math.max(0, Number(v)) / top) * 100}%`, background: COLORS[i] }} />)}
            </button>
          ))}
        </div>
        <div className="flex gap-2">{rows.map((r) => <span key={r.id} className="flex-1 min-w-8 text-center text-[11px] text-[#64748B] pt-1 whitespace-nowrap">{r.label}</span>)}</div>
      </div>
    </figure>
  );
}
