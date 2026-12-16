"use client";

import { useCallback, useEffect, useState } from 'react';
import { apiJson } from '../../../utils/api';
import { Card, Field, Notice, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const EMPTY = { id: null, name: '', contactPerson: '', phone: '', email: '', address: '', city: '', state: '', licenseNumber: '', gstin: '', isActive: true };
const FIELDS = [
  ['name', 'Dealer name *', true], ['contactPerson', 'Contact person'], ['phone', 'Phone'], ['email', 'E-mail'],
  ['city', 'City *', true], ['state', 'State *', true], ['address', 'Address'], ['licenseNumber', 'Drug licence no.'], ['gstin', 'GSTIN'],
];

export default function AdminDealers() {
  const [dealers, setDealers] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => apiJson('/api/dealers').then(setDealers).catch((e) => setNotice({ ok: false, text: e.message })), []);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiJson(form.id ? `/api/dealers/${form.id}` : '/api/dealers', { method: form.id ? 'PUT' : 'POST', body: form });
      setNotice({ ok: true, text: `${form.name} saved.` });
      setForm(EMPTY);
      load();
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    }
    setSaving(false);
  };

  const remove = async (dealer) => {
    if (!window.confirm(`Delete ${dealer.name}?`)) return;
    try {
      await apiJson(`/api/dealers/${dealer.id}`, { method: 'DELETE' });
      setNotice({ ok: true, text: `${dealer.name} deleted.` });
      if (form.id === dealer.id) setForm(EMPTY);
      load();
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    }
  };

  const edit = (dealer) => {
    setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, dealer[k] ?? ''])));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <Notice notice={notice} />
      <Card title={form.id ? 'Edit dealer' : 'Add a dealer'}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FIELDS.map(([key, label, required]) => (
              <Field key={key} label={label}>
                <input className={inputCls} value={form[key]} required={required} type={key === 'email' ? 'email' : 'text'}
                  maxLength={key === 'gstin' ? 30 : 255} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
              </Field>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-[#334155]">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Show in the public dealer directory
          </label>
          <div className="flex gap-3">
            <button className={primaryBtn} disabled={saving}>{saving ? 'Saving...' : form.id ? 'Update dealer' : 'Add dealer'}</button>
            {form.id && <button type="button" className={plainBtn} onClick={() => setForm(EMPTY)}>Cancel</button>}
          </div>
        </form>
      </Card>
      <Card title={`Dealers (${dealers.length})`}>
        {dealers.length === 0 ? <p className="text-sm text-[#64748B]">No dealers yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-[#64748B]"><tr><th className="py-2 pr-4">Name</th><th className="pr-4">Location</th><th className="pr-4">Contact</th><th className="pr-4">Status</th><th /></tr></thead>
              <tbody>
                {dealers.map((d) => (
                  <tr key={d.id} className="border-t border-[#E2E8F0]">
                    <td className="py-3 pr-4 font-semibold text-[#0F172A]">{d.name}</td>
                    <td className="pr-4">{d.city}, {d.state}</td>
                    <td className="pr-4">{[d.contactPerson, d.phone].filter(Boolean).join(', ') || '-'}</td>
                    <td className="pr-4">{d.isActive ? 'Public' : 'Hidden'}</td>
                    <td className="text-right whitespace-nowrap">
                      <button onClick={() => edit(d)} className="text-secondary font-semibold mr-4">Edit</button>
                      <button onClick={() => remove(d)} className="text-red-600 font-semibold">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
