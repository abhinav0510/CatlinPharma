"use client";

import { useCallback, useEffect, useState } from 'react';
import { apiJson, fetchApi } from '../../utils/api';
import { showDate } from '../../utils/billing';
import { Field, inputCls, plainBtn, primaryBtn } from './ui';

/** The pieces that the CRM screens share. */

/** [data, reload, error]. endpoint = null loads nothing. */
export const useApi = (endpoint) => {
  const [state, setState] = useState({});
  const load = useCallback(() => (endpoint
    ? apiJson(endpoint).then((data) => setState({ endpoint, data }), (e) => setState((s) => ({ ...s, error: e.message })))
    : Promise.resolve()), [endpoint]);
  useEffect(() => { load(); }, [load]);
  return [state.data, load, state.error];
};

/** The value once it has stopped changing for a moment, so that typing does not send a request per letter. */
export const useLater = (value) => {
  const [later, setLater] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setLater(value), 300);
    return () => clearTimeout(timer);
  }, [value]);
  return later;
};

/** notice for <Notice>, and run(action, text): shows the result and then reloads. Resolves to the answer, or false. */
export const useAction = (reload) => {
  const [notice, setNotice] = useState(null);
  const run = async (action, text) => {
    try {
      const result = await action();
      setNotice(text ? { ok: true, text: typeof text === 'function' ? text(result) : text } : null);
      await reload?.();
      return result ?? true;
    } catch (e) {
      setNotice({ ok: false, text: e.message });
      document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    }
  };
  return { notice, setNotice, run };
};

const read = (form, fields) => {
  const data = new FormData(form);
  return Object.fromEntries(fields.map((f) => {
    if (f.type === 'checkbox') return [f.name, data.has(f.name)];
    if (f.type === 'multi') return [f.name, data.getAll(f.name)];
    const value = data.get(f.name) ?? '';
    return [f.name, value === '' ? null : f.type === 'number' || f.id ? Number(value) : value];
  }));
};

/**
 * A form from a list of fields: { name, label, type, options: [[value, label]], required, id (a select that holds an id), hint, wide }.
 * onSave gets the values and returns false when they could not be stored; then the form keeps them.
 */
export const AutoForm = ({ fields, initial = {}, onSave, submit = 'Save', onCancel, children }) => {
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    const ok = await onSave(read(form, fields), e.nativeEvent.submitter?.value);
    setBusy(false);
    if (ok !== false) form.reset();
  };
  return (
    <form onSubmit={save} className="space-y-4">
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {fields.map(({ name, label, type = 'text', options, required, id, wide, ...rest }) => {
          const common = { name, required, defaultValue: initial[name] ?? rest.defaultValue ?? '', className: inputCls };
          const text = `${label}${required ? ' *' : ''}`;
          if (type === 'checkbox') return <label key={name} className="flex items-center gap-2 text-sm self-end pb-2.5"><input type="checkbox" name={name} defaultChecked={initial[name] ?? rest.defaultValue ?? false} /> {label}</label>;
          if (type === 'multi') return (
            <fieldset key={name} className="sm:col-span-2 lg:col-span-3 text-sm"><legend className="text-xs font-semibold text-[#475569] mb-1.5">{text}</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2">{options.map(([v, l]) => <label key={v} className="flex items-center gap-2"><input type="checkbox" name={name} value={v} defaultChecked={(initial[name] || []).includes(v)} /> {l}</label>)}</div>
            </fieldset>
          );
          return (
            <div key={name} className={wide || type === 'textarea' ? 'sm:col-span-2 lg:col-span-3' : ''}>
              <Field label={text}>
                {options ? <select {...common}>{!(required && common.defaultValue) && <option value="">{required ? 'Choose...' : '-'}</option>}{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  : type === 'textarea' ? <textarea rows={2} maxLength={1000} {...rest} {...common} />
                    : <input type={type} maxLength={type === 'text' ? 255 : undefined} step={type === 'number' ? 'any' : undefined} {...rest} {...common} />}
              </Field>
            </div>
          );
        })}
      </div>
      {children}
      <div className="flex flex-wrap gap-3"><button className={primaryBtn} disabled={busy}>{submit}</button>{onCancel && <button type="button" className={plainBtn} onClick={onCancel}>Close</button>}</div>
    </form>
  );
};

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="flex flex-wrap gap-2" role="tablist">
    {Object.entries(tabs).map(([key, label]) => (
      <button key={key} type="button" role="tab" aria-selected={value === key} onClick={() => onChange(key)} className={`px-4 py-2 rounded-full text-sm font-semibold ${value === key ? 'bg-primary text-white' : 'bg-white border border-[#E2E8F0] text-[#475569]'}`}>{label}</button>
    ))}
  </div>
);

const GREEN = ['APPROVED', 'WON', 'RELEASED', 'PAID', 'RECEIVED', 'SUPPLIED', 'SENT', 'CONVERTED', 'DELIVERED'];
const RED = ['REJECTED', 'LOST', 'CANCELLED', 'WITHDRAWN', 'STOPPED', 'FAILED', 'MISSING'];
export const words = (value) => (value ? value.charAt(0) + value.slice(1).toLowerCase().replaceAll('_', ' ') : '-');
export const Badge = ({ value, label }) => (
  <span className={`inline-block whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-semibold ${GREEN.includes(value) ? 'bg-green-50 text-green-700' : RED.includes(value) ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{label || words(value)}</span>
);

const WARNINGS = {
  NO_LOCATION: 'no location', INACCURATE_LOCATION: 'inaccurate location', FAR_AWAY: 'far from the known place', VERY_SHORT: 'under 2 minutes', SENT_LATER: 'sent later',
  OVERLAPS: 'overlaps another visit', IMPOSSIBLE_TRAVEL: 'impossible travel time',
};
export const Warnings = ({ flags }) => (flags ? <span className="text-xs text-amber-700 font-semibold">{flags.split(',').map((f) => WARNINGS[f]).join(', ')}</span> : null);

export const LinkButton = ({ red, children, ...props }) => <button type="button" className={`font-semibold text-sm whitespace-nowrap mr-4 ${red ? 'text-red-600' : 'text-secondary'}`} {...props}>{children}</button>;

export const Period = ({ value, onChange, children }) => (
  <div className="flex flex-wrap items-end gap-4">
    <Field label="From"><input type="date" className={inputCls} value={value.from} onChange={(e) => e.target.value && onChange({ ...value, from: e.target.value })} /></Field>
    <Field label="To"><input type="date" className={inputCls} value={value.to} onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value })} /></Field>
    {children}
  </div>
);

/** Private files need the sign-in token, so a plain link cannot open them. */
export const openDocument = async (id) => {
  const tab = window.open('', '_blank'); // before waiting, or the browser blocks it
  const response = await fetchApi(`/api/documents/file/${id}`);
  if (!response.ok) { tab?.close(); throw new Error('This file cannot be opened.'); }
  const url = URL.createObjectURL(await response.blob());
  if (tab) tab.location = url; else window.location.assign(url);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

export const uploadDocument = async (type, id, file) => {
  const body = new FormData();
  body.append('file', file);
  const response = await fetchApi(`/api/documents/${type}/${id}`, { method: 'POST', body });
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'The file could not be stored.');
};

export const Documents = ({ type, id, editable = true }) => {
  const [list, reload, error] = useApi(`/api/documents/${type}/${id}`);
  const { notice, run } = useAction(reload);
  const problem = error || (notice && !notice.ok && notice.text);
  return (
    <div className="space-y-2 text-sm">
      {problem && <p role="alert" className="text-red-600">{problem}</p>}
      {list?.length === 0 && <p className="text-[#64748B]">No documents.</p>}
      <ul className="space-y-1">{list?.map((d) => (
        <li key={d.id} className="flex flex-wrap items-center gap-x-3"><LinkButton onClick={() => run(() => openDocument(d.id))}>{d.title}</LinkButton><span className="text-xs text-[#64748B]">{showDate(d.createdAt)}, {d.uploadedBy}</span>
          {editable && <LinkButton red onClick={() => window.confirm(`Delete ${d.title}?`) && run(() => apiJson(`/api/documents/file/${d.id}`, { method: 'DELETE' }))}>Delete</LinkButton>}</li>
      ))}</ul>
      {editable && <label className="inline-block text-xs font-semibold text-[#475569]">Add a file (PDF, JPG or PNG, 10 MB at most)<input type="file" accept=".pdf,.jpg,.jpeg,.png" className="block mt-1 font-normal text-sm" onChange={(e) => { const file = e.target.files[0]; e.target.value = ''; if (file) run(() => uploadDocument(type, id, file)); }} /></label>}
    </div>
  );
};

/** Search field with suggestions; onPick gets the chosen item. items: { id, name, ... } */
export const Picker = ({ items, label, detail = () => '', onPick, placeholder = 'Type to search' }) => {
  const [text, setText] = useState('');
  const q = text.trim().toLowerCase();
  const found = q ? (items || []).filter((i) => `${i.name} ${detail(i)}`.toLowerCase().includes(q)).slice(0, 8) : [];
  const pick = (item) => { setText(''); onPick(item); };
  return (
    <div className="relative">
      <input aria-label={label} placeholder={placeholder} className={inputCls} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (found[0]) pick(found[0]); } }} />
      {q && (
        <ul className="absolute z-20 left-0 right-0 mt-1 bg-white border border-[#CBD5E1] rounded-xl shadow-lg overflow-hidden">
          {found.length === 0 && <li className="px-4 py-3 text-sm text-[#64748B]">Nothing found.</li>}
          {found.map((i) => <li key={i.key || i.id}><button type="button" onClick={() => pick(i)} className="w-full text-left px-4 py-2.5 text-sm hover:bg-[#FAFBFD]"><strong>{i.name}</strong> <span className="text-[#64748B]">{detail(i)}</span></button></li>)}
        </ul>
      )}
    </div>
  );
};

export const options = (list) => (list || []).map((x) => [x.id, x.name]);
