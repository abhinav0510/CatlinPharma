"use client";

import { useState } from 'react';
import Link from 'next/link';
import { apiJson } from '../../../utils/api';
import { TRADE_TYPES, isoDay, money, showDate } from '../../../utils/billing';
import { Contact, NoteForm } from '../../../components/admin/History';
import { AutoForm, LinkButton, options, useAction, useApi } from '../../../components/admin/kit';
import { Card, Field, Notice, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const STAGES = { NEW: 'New', QUALIFIED: 'Qualified', QUOTED: 'Quoted', WON: 'Won', LOST: 'Lost' };
const SOURCES = ['Website', 'Visit', 'Phone', 'Trade fair', 'Recommendation', 'Other'].map((s) => [s, s]);

export default function Leads() {
  const [leads, reload, error] = useApi('/api/crm/leads');
  const [followUps, reloadFollowUps] = useApi('/api/crm/follow-ups');
  const [org] = useApi('/api/org');
  const { notice, run } = useAction(() => Promise.all([reload(), reloadFollowUps()]));
  const [form, setForm] = useState(null);
  const [noteFor, setNoteFor] = useState(null);

  const save = async (v) => {
    const ok = await run(() => apiJson(form.id ? `/api/crm/leads/${form.id}` : '/api/crm/leads', { method: form.id ? 'PUT' : 'POST', body: { ...v, stage: form.stage, lostReason: form.lostReason } }), 'Lead saved.');
    if (ok) setForm(null);
    return ok;
  };
  const move = (l, stage) => {
    const lostReason = stage === 'LOST' ? window.prompt('Why was it lost?') : null;
    if (stage === 'LOST' && !lostReason) return;
    run(() => apiJson(`/api/crm/leads/${l.id}`, { method: 'PUT', body: { ...l, stage, lostReason } }), `${l.company}: ${STAGES[stage]}`);
  };
  return (
    <div className="space-y-6">
      <Notice notice={notice || (error && { ok: false, text: error })} />
      {form ? <Card title={form.id ? `Edit ${form.company}` : 'New lead'}><AutoForm key={form.id || 'new'} initial={form} onSave={save} onCancel={() => setForm(null)} fields={[
        { name: 'company', label: 'Company', required: true }, { name: 'contactPerson', label: 'Contact person' }, { name: 'phone', label: 'Phone', maxLength: 30 }, { name: 'email', label: 'E-mail', type: 'email' }, { name: 'city', label: 'Town', maxLength: 100 }, { name: 'source', label: 'Source', options: SOURCES },
        { name: 'expectedValue', label: 'Expected value', type: 'number', min: 0 }, { name: 'expectedOn', label: 'Expected by', type: 'date' }, ...(org?.staff.length > 1 ? [{ name: 'userId', label: 'Responsible', options: options(org.staff), id: true }] : []), { name: 'interest', label: 'Interested in', type: 'textarea' }]} /></Card>
        : <button className={primaryBtn} onClick={() => setForm({})}>New lead</button>}

      {followUps?.length > 0 && (
        <Card title="My open follow-ups"><ul className="divide-y divide-[#E2E8F0] text-sm">{followUps.map((f) => <li key={f.id} className="py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1"><span className={f.followUpOn < isoDay() ? 'text-red-600 font-semibold' : ''}>{showDate(f.followUpOn)}</span><strong>{f.name}</strong><span className="grow">{f.note}</span><Contact phone={f.phone} /><LinkButton onClick={() => run(() => apiJson(`/api/crm/follow-ups/${f.id}/done`, { method: 'POST' }), 'Done.')}>Done</LinkButton></li>)}</ul></Card>
      )}

      <div className="grid md:grid-cols-2 xl:grid-cols-5 gap-4 items-start">
        {Object.entries(STAGES).map(([stage, label]) => {
          const list = leads?.filter((l) => l.stage === stage) || [];
          return (
            <section key={stage} aria-label={label} className="bg-[#F1F5F9] rounded-2xl p-3 space-y-3">
              <h2 className="font-bold text-sm flex justify-between"><span>{label} ({list.length})</span><span className="font-normal text-[#64748B]">{money(list.reduce((n, l) => n + (Number(l.expectedValue) || 0), 0))}</span></h2>
              {list.map((l) => (
                <article key={l.id} className="bg-white border border-[#E2E8F0] rounded-xl p-3 text-sm space-y-1.5">
                  <p className="font-bold">{l.company}</p>
                  <p className="text-xs text-[#64748B]">{[l.contactPerson, l.city, l.source, l.owner].filter(Boolean).join(', ')}</p>
                  {l.interest && <p className="line-clamp-3">{l.interest}</p>}
                  <p>{l.expectedValue > 0 && <strong>{money(l.expectedValue)} </strong>}{l.expectedOn && `by ${showDate(l.expectedOn)}`}</p>
                  {l.nextFollowUp && <p className="text-xs text-amber-700">Follow-up {showDate(l.nextFollowUp)}</p>}
                  {l.lostReason && stage === 'LOST' && <p className="text-xs text-red-600">{l.lostReason}</p>}
                  <Contact phone={l.phone} />
                  <div className="pt-1"><LinkButton onClick={() => { setForm(l); document.querySelector('main')?.scrollTo({ top: 0 }); }}>Edit</LinkButton><LinkButton onClick={() => setNoteFor(noteFor === l.id ? null : l.id)}>Note</LinkButton></div>
                  {noteFor === l.id && <div className="[&_.grid]:!grid-cols-1 [&_.col-span-2]:!col-span-1 [&_div]:!col-span-1"><NoteForm target={{ leadId: l.id }} run={run} onSaved={() => setNoteFor(null)} /></div>}
                  <Field label="Stage"><select aria-label={`Stage of ${l.company}`} className={inputCls} value={stage} onChange={(e) => move(l, e.target.value)}>{Object.entries(STAGES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                  {l.customerId ? <Link className="text-secondary font-semibold" href={`/admin/customers/${l.customerId}`}>Open customer</Link> : stage !== 'LOST' && (
                    <select aria-label={`Make ${l.company} a customer`} className={inputCls} value="" onChange={(e) => run(() => apiJson(`/api/crm/leads/${l.id}/customer`, { method: 'POST', body: { type: e.target.value } }), `${l.company} is now a customer. Add licence and GSTIN on the Customers page.`)}><option value="">Make a customer...</option>{TRADE_TYPES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                  )}
                  {l.customerId && stage !== 'LOST' && <Link className={`${plainBtn} block text-center !py-1.5`} href={`/admin/orders/new?customer=${l.customerId}&lead=${l.id}`}>Quotation or order</Link>}
                </article>
              ))}
            </section>
          );
        })}
      </div>
      <p className="text-xs text-[#64748B]">Won and lost leads stay on this page for 180 days.</p>
    </div>
  );
}
