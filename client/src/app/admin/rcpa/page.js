"use client";

import { useState } from 'react';
import { apiJson } from '../../../utils/api';
import { isoDay, monthStart, showDate } from '../../../utils/billing';
import { downloadCsv } from '../../../utils/csv';
import { Period, options, useAction, useApi } from '../../../components/admin/kit';
import { Card, Field, Notice, Table, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const line = () => ({ key: crypto.randomUUID(), productId: '', ours: '', rivals: [{ key: crypto.randomUUID(), brand: '', company: '', quantity: '' }] });

/** Retail chemist prescription audit: what a chemist sells of our products and of competing brands. */
export default function Rcpa() {
  const [period, setPeriod] = useState({ from: monthStart(), to: isoDay() });
  const [report, reload, error] = useApi(`/api/field/rcpa?${new URLSearchParams(period)}`);
  const [lists] = useApi('/api/field/today');
  const { notice, run } = useAction(reload);
  const [lines, setLines] = useState(() => [line()]);
  const change = (key, values) => setLines(lines.map((l) => (l.key === key ? { ...l, ...values } : l)));
  const rival = (l, key, values) => change(l.key, { rivals: l.rivals.map((r) => (r.key === key ? { ...r, ...values } : r)) });

  const save = async (e) => {
    e.preventDefault();
    const form = e.currentTarget, f = Object.fromEntries(new FormData(form));
    const items = lines.filter((l) => l.productId).flatMap((l) => [
      { productId: Number(l.productId), brand: lists.products.find((p) => String(p.id) === l.productId).name, company: null, quantity: Number(l.ours) || 0 },
      ...l.rivals.filter((r) => r.brand).map((r) => ({ productId: Number(l.productId), brand: r.brand, company: r.company || 'Unknown company', quantity: Number(r.quantity) || 0 })),
    ]);
    if (await run(() => apiJson('/api/field/rcpa', { method: 'POST', body: { day: f.day, customerId: Number(f.customerId), doctorId: f.doctorId ? Number(f.doctorId) : null, feedback: f.feedback, demand: f.demand, items } }), 'Audit saved.')) { form.reset(); setLines([line()]); }
  };
  const share = (p) => (Number(p.ours) + Number(p.competitors) ? `${Math.round((Number(p.ours) / (Number(p.ours) + Number(p.competitors))) * 100)}%` : '-');
  return (
    <div className="space-y-6">
      <Notice notice={notice || (error && { ok: false, text: error })} />
      <Card title="New audit at a chemist">
        <form onSubmit={save} className="space-y-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="Chemist *"><select name="customerId" required defaultValue="" className={inputCls}><option value="" disabled>Choose...</option>{options(lists?.customers.filter((c) => c.type === 'PHARMACY')).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Day *"><input name="day" type="date" required max={isoDay()} defaultValue={isoDay()} className={inputCls} /></Field>
            <Field label="Mainly prescribed by"><select name="doctorId" defaultValue="" className={inputCls}><option value="">Not known</option>{options(lists?.doctors).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          </div>
          {lines.map((l, i) => (
            <fieldset key={l.key} className="border border-[#E2E8F0] rounded-xl p-4 space-y-3">
              <div className="grid sm:grid-cols-3 gap-3">
                <select aria-label={`Our product ${i + 1}`} required className={inputCls} value={l.productId} onChange={(e) => change(l.key, { productId: e.target.value })}><option value="">Our product...</option>{options(lists?.products).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
                <input aria-label={`Our packs ${i + 1}`} type="number" min="0" placeholder="Packs sold" className={inputCls} value={l.ours} onChange={(e) => change(l.key, { ours: e.target.value })} />
              </div>
              {l.rivals.map((r, n) => (
                <div key={r.key} className="grid sm:grid-cols-3 gap-3 pl-4 border-l-2 border-[#E2E8F0]">
                  <input aria-label={`Competing brand ${i + 1}.${n + 1}`} placeholder="Competing brand" maxLength={255} className={inputCls} value={r.brand} onChange={(e) => rival(l, r.key, { brand: e.target.value })} />
                  <input aria-label={`Company ${i + 1}.${n + 1}`} placeholder="Company" maxLength={255} className={inputCls} value={r.company} onChange={(e) => rival(l, r.key, { company: e.target.value })} />
                  <input aria-label={`Packs ${i + 1}.${n + 1}`} type="number" min="0" placeholder="Packs sold" className={inputCls} value={r.quantity} onChange={(e) => rival(l, r.key, { quantity: e.target.value })} />
                </div>
              ))}
              <button type="button" className="text-secondary text-sm font-semibold" onClick={() => change(l.key, { rivals: [...l.rivals, { key: crypto.randomUUID(), brand: '', company: '', quantity: '' }] })}>Add a competing brand</button>
            </fieldset>
          ))}
          <button type="button" className={plainBtn} onClick={() => setLines([...lines, line()])}>Add another product</button>
          <div className="grid sm:grid-cols-2 gap-4"><Field label="Feedback of the chemist"><textarea name="feedback" rows={2} maxLength={1000} className={inputCls} /></Field><Field label="Demand, missing products"><textarea name="demand" rows={2} maxLength={1000} className={inputCls} /></Field></div>
          <p className="text-xs text-[#64748B]">Never enter or photograph names of patients or prescriptions. Ask the chemist for totals only.</p>
          <button className={primaryBtn}>Save audit</button>
        </form>
      </Card>
      <Period value={period} onChange={setPeriod} />
      <Card title="Our share at audited chemists">
        <Table empty="No audits in this period." rows={report?.products} head={['Product', 'Territory', 'Ours', 'Competitors', 'Our share']} row={(p) => [p.product, p.territory || '-', p.ours, p.competitors, <strong key="s">{share(p)}</strong>]} />
        {report?.products.length > 0 && <button className={`${plainBtn} mt-4`} onClick={() => downloadCsv(`rcpa-${period.from}-to-${period.to}`, ['product', 'territory', 'ours', 'competitors'], report.products)}>Download (CSV)</button>}
      </Card>
      <Card title="Strongest competitors"><Table empty="None recorded." rows={report?.competitors} head={['Brand', 'Company', 'Against', 'Packs', 'Chemists']} row={(c) => [c.brand, c.company, c.product, c.quantity, c.chemists]} /></Card>
      <Card title="Audits"><Table empty="No audits in this period." rows={report?.entries} head={['Day', 'By', 'Chemist', 'Doctor', 'Packs', 'Feedback and demand']} row={(r) => [showDate(r.day), r.who, r.chemist, r.doctor || '-', r.items, [r.feedback, r.demand].filter(Boolean).join(' / ') || '-']} /></Card>
    </div>
  );
}
