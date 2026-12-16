"use client";

import { parseList } from '../../utils/content';
import { inputCls } from './ui';

/** Edits a small list that is stored in one setting as JSON. fields = [[key, placeholder], ...] */
export default function ListEditor({ label, fields, value, onChange }) {
  const rows = parseList(value);
  const save = (next) => onChange(next.length ? JSON.stringify(next) : '');

  return (
    <div>
      <p className="text-sm font-semibold text-[#334155] mb-2">{label}</p>
      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="flex gap-2 items-center">
            <div className="grid sm:grid-cols-2 gap-2 grow">
              {fields.map(([key, placeholder]) => (
                <input key={key} className={inputCls} placeholder={placeholder} aria-label={`${label} ${i + 1}: ${placeholder}`} value={row[key] || ''}
                  onChange={(e) => save(rows.map((r, j) => (j === i ? { ...r, [key]: e.target.value } : r)))} />
              ))}
            </div>
            <button type="button" onClick={() => save(rows.filter((_, j) => j !== i))} aria-label={`Remove entry ${i + 1}`} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
              <span className="material-symbols-outlined block text-lg">delete</span>
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => save([...rows, {}])} className="mt-2 text-sm font-semibold text-secondary hover:underline">Add entry</button>
    </div>
  );
}
