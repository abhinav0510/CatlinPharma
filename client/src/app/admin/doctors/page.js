"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiJson } from '../../../utils/api';
import { showDate } from '../../../utils/billing';
import { hasRole } from '../../../components/admin/roles';
import { Contact } from '../../../components/admin/History';
import { AutoForm, LinkButton, options, useAction, useApi } from '../../../components/admin/kit';
import { Card, Field, Notice, Table, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const CLASSES = [['A', 'A (most important)'], ['B', 'B'], ['C', 'C']];

export default function Doctors() {
  const [filter, setFilter] = useState({ q: '', territoryId: '', grade: '', page: 0 });
  const [query, setQuery] = useState('page=0');
  const [list, reload, error] = useApi(`/api/doctors?${query}`);
  const [org] = useApi('/api/org');
  const [me] = useApi('/api/account');
  const { notice, run } = useAction(reload);
  const [form, setForm] = useState(null);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(new URLSearchParams(Object.entries(filter).filter(([, v]) => v !== ''))), 250);
    return () => clearTimeout(timer);
  }, [filter]);
  const set = (key) => (e) => setFilter({ ...filter, page: 0, [key]: e.target.value });
  const leads = hasRole(me, 'SAM');
  const save = async (v) => {
    const ok = await run(() => apiJson(form.id ? `/api/doctors/${form.id}` : '/api/doctors', { method: form.id ? 'PUT' : 'POST', body: v }), `${v.name} saved.`);
    if (ok) setForm(null);
    return ok;
  };
  const pages = Math.ceil((list?.total || 0) / 50);
  return (
    <div className="space-y-6">
      <Notice notice={notice || (error && { ok: false, text: error })} />
      {form ? (
        <Card title={form.id ? `Edit ${form.name}` : 'Add a doctor'}>
          <AutoForm key={form.id || 'new'} initial={form} onSave={save} onCancel={() => setForm(null)} fields={[
            { name: 'name', label: 'Name', required: true }, { name: 'speciality', label: 'Speciality', maxLength: 100 }, { name: 'qualification', label: 'Qualification', maxLength: 100 },
            { name: 'registrationNumber', label: 'Registration no. (needed for samples)', maxLength: 50 }, { name: 'council', label: 'Medical council', maxLength: 100 }, { name: 'grade', label: 'Class', options: CLASSES },
            { name: 'phone', label: 'Phone', maxLength: 30 }, { name: 'email', label: 'E-mail', type: 'email' }, { name: 'city', label: 'Town', maxLength: 100 }, { name: 'address', label: 'Address (needed for samples)', wide: true, maxLength: 500 },
            ...(leads ? [{ name: 'territoryId', label: 'Territory', options: options(org?.units), id: true }, { name: 'assignedRepId', label: 'Representative', options: options(org?.staff.filter((s) => s.isActive)), id: true }] : []),
            { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true }]} />
        </Card>
      ) : <button className={primaryBtn} onClick={() => setForm({})}>Add a doctor</button>}
      <Card title={`Doctors${list ? ` (${list.total})` : ''}`}>
        <div className="flex flex-wrap items-end gap-4 mb-4">
          <Field label="Search"><input className={inputCls} placeholder="Name, town, speciality, phone" value={filter.q} onChange={set('q')} /></Field>
          <Field label="Territory"><select className={inputCls} value={filter.territoryId} onChange={set('territoryId')}><option value="">All</option>{options(org?.units).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Class"><select className={inputCls} value={filter.grade} onChange={set('grade')}><option value="">All</option>{CLASSES.map(([v]) => <option key={v}>{v}</option>)}</select></Field>
        </div>
        <Table empty="No doctors found." rows={list?.rows} head={['Name', 'Speciality', 'Class', 'Town', 'Phone', 'Territory', 'Representative', 'Last visit', '']} row={(d) => [
          <Link key="n" href={`/admin/doctors/${d.id}`} className="font-semibold text-secondary hover:underline">{d.name}{!d.isActive && ' (inactive)'}</Link>, d.speciality || '-', d.grade || '-', d.city || '-', <Contact key="c" phone={d.phone} />, d.territory || '-', d.rep || '-', showDate(d.lastVisit) || 'Never',
          <span key="a" className="whitespace-nowrap"><LinkButton onClick={() => { setForm(d); document.querySelector('main')?.scrollTo({ top: 0 }); }}>Edit</LinkButton>{hasRole(me, 'SA') && <LinkButton red onClick={() => window.confirm(`Delete ${d.name}?`) && run(() => apiJson(`/api/doctors/${d.id}`, { method: 'DELETE' }), 'Deleted.')}>Delete</LinkButton>}</span>]} />
        {pages > 1 && <div className="flex items-center gap-4 mt-4 text-sm"><button className={plainBtn} disabled={filter.page === 0} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Previous</button>Page {filter.page + 1} of {pages}<button className={plainBtn} disabled={filter.page + 1 >= pages} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Next</button></div>}
      </Card>
    </div>
  );
}
