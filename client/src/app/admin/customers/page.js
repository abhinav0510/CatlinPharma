"use client";

import { useCallback, useEffect, useState } from 'react';
import { apiJson } from '../../../utils/api';
import Link from 'next/link';
import { CUSTOMER_TYPES, STATE_OPTIONS, STOCKISTS, TRADE_TYPES, isoDay, money } from '../../../utils/billing';
import { hasRole } from '../../../components/admin/roles';
import { Badge, useApi } from '../../../components/admin/kit';
import { Card, Field, Notice, Table, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const EMPTY = { id: null, name: '', type: 'PATIENT', phone: '', email: '', address: '', stateCode: '', gstin: '', drugLicense: '', creditLimit: '', isActive: true, contactPerson: '', city: '', pincode: '', licenseExpiry: '', territoryId: '', assignedRepId: '', suppliedById: '' };

export default function Customers() {
  const [customers, setCustomers] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState(null);
  const [type, setType] = useState('');
  const [org] = useApi('/api/org');
  const [me] = useApi('/api/account');
  const office = hasRole(me, 'SAB');

  const load = useCallback(() => apiJson('/api/customers').then(setCustomers).catch((e) => setNotice({ ok: false, text: e.message })), []);
  useEffect(() => { load(); }, [load]);

  const run = async (action, text) => {
    try {
      await action();
      setNotice({ ok: true, text });
      setForm(EMPTY);
      load();
    } catch (e) {
      setNotice({ ok: false, text: e.message });
    }
  };
  const save = (e) => {
    e.preventDefault();
    const body = { ...form, creditLimit: Number(form.creditLimit) || 0, ...Object.fromEntries(['territoryId', 'assignedRepId', 'suppliedById'].map((k) => [k, Number(form[k]) || null])), licenseExpiry: form.licenseExpiry || null, type: !office && form.type === 'PATIENT' ? 'PHARMACY' : form.type };
    run(() => apiJson(form.id ? `/api/customers/${form.id}` : '/api/customers', { method: form.id ? 'PUT' : 'POST', body }), office ? `${form.name} saved.` : `${form.name} sent for approval.`);
  };
  const remove = (c) => window.confirm(`Delete ${c.name}?`) && run(() => apiJson(`/api/customers/${c.id}`, { method: 'DELETE' }), `${c.name} deleted.`);
  const edit = (c) => {
    setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, c[k] ?? ''])));
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const shown = customers?.filter((c) => `${c.name} ${c.phone || ''}`.toLowerCase().includes(query.trim().toLowerCase()) && (!type || c.type === type));
  const names = (list, id) => list?.find((x) => x.id === id)?.name || '-';

  return (
    <div className="space-y-6">
      <Notice notice={notice} />
      <Card title={form.id ? 'Edit customer' : 'Add a customer'}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field label="Name *"><input required maxLength={255} className={inputCls} value={form.name} onChange={set('name')} /></Field>
            <Field label="Type"><select className={inputCls} value={form.type} onChange={set('type')}>{(office ? Object.entries(CUSTOMER_TYPES) : TRADE_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            {form.type !== 'PATIENT' && <Field label="Contact person"><input maxLength={255} className={inputCls} value={form.contactPerson} onChange={set('contactPerson')} /></Field>}
            <Field label="Phone"><input maxLength={30} className={inputCls} value={form.phone} onChange={set('phone')} /></Field>
            <Field label="E-mail"><input type="email" maxLength={255} className={inputCls} value={form.email} onChange={set('email')} /></Field>
            <Field label="Address"><input maxLength={500} className={inputCls} value={form.address} onChange={set('address')} /></Field>
            <Field label="Town"><input maxLength={100} className={inputCls} value={form.city} onChange={set('city')} /></Field>
            <Field label="PIN code"><input maxLength={10} className={inputCls} value={form.pincode} onChange={set('pincode')} /></Field>
            <Field label="State (decides CGST/SGST or IGST)"><select className={inputCls} value={form.stateCode} onChange={set('stateCode')}><option value="">Same as our state</option>{STATE_OPTIONS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            {form.type !== 'PATIENT' && <Field label="GSTIN"><input maxLength={15} className={`${inputCls} uppercase`} value={form.gstin} onChange={set('gstin')} /></Field>}
            {form.type !== 'PATIENT' && <Field label="Drug licence no. (needed for prescription medicines)"><input maxLength={100} className={inputCls} value={form.drugLicense} onChange={set('drugLicense')} /></Field>}
            {form.type !== 'PATIENT' && <Field label="Drug licence valid until"><input type="date" className={inputCls} value={form.licenseExpiry} onChange={set('licenseExpiry')} /></Field>}
            {form.type !== 'PATIENT' && org?.units.length > 0 && <Field label="Territory"><select className={inputCls} value={form.territoryId} onChange={set('territoryId')}><option value="">-</option>{org.units.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.level})</option>)}</select></Field>}
            {form.type !== 'PATIENT' && org?.staff.length > 1 && <Field label="Representative"><select className={inputCls} value={form.assignedRepId} onChange={set('assignedRepId')}><option value="">-</option>{org.staff.filter((x) => x.isActive).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>}
            {form.type !== 'PATIENT' && !STOCKISTS.includes(form.type) && <Field label="Supplied by stockist"><select className={inputCls} value={form.suppliedById} onChange={set('suppliedById')}><option value="">Directly by us</option>{customers?.filter((x) => STOCKISTS.includes(x.type)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>}
            {office && <Field label="Credit limit (empty = no limit)"><input type="number" min="0" step="0.01" className={inputCls} value={form.creditLimit} onChange={set('creditLimit')} /></Field>}
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label>
          <div className="flex gap-3"><button className={primaryBtn}>{form.id ? 'Update customer' : 'Add customer'}</button>{form.id && <button type="button" className={plainBtn} onClick={() => setForm(EMPTY)}>Cancel</button>}</div>
        </form>
      </Card>
      <Card title="Customers">
        <input className={`${inputCls} max-w-sm mb-4`} placeholder="Search name or phone" aria-label="Search customers" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Type of customers" className={`${inputCls} !w-auto sm:ml-3 mb-4`} value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option>{Object.entries(CUSTOMER_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <Table empty="No customers found." rows={shown} head={['Name', 'Type', 'Town', 'Phone', 'Territory', 'Representative', 'Due', '']} row={(c) => [
          <span key="n"><Link href={`/admin/customers/${c.id}`} className="font-semibold text-secondary hover:underline">{c.name}</Link>{!c.isActive && ' (inactive)'} {c.status !== 'APPROVED' && <Badge value={c.status} label={c.status === 'PENDING' ? 'Waiting for approval' : undefined} />}{c.licenseExpiry && c.licenseExpiry < isoDay() && <span className="block text-xs text-red-600">Drug licence expired</span>}</span>, CUSTOMER_TYPES[c.type], c.city || '-', c.phone || '-', names(org?.units, c.territoryId), names(org?.staff, c.assignedRepId),
          <span key="o" className={c.outstanding > 0 ? 'text-amber-700 font-semibold' : ''}>{money(c.outstanding)}</span>,
          office && <span key="a" className="whitespace-nowrap"><button onClick={() => edit(c)} className="text-secondary font-semibold mr-4">Edit</button><button onClick={() => remove(c)} className="text-red-600 font-semibold">Delete</button></span>,
        ]} />
      </Card>
    </div>
  );
}
