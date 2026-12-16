"use client";

import { apiJson } from '../../utils/api';
import { isoDay, showDate } from '../../utils/billing';
import { AutoForm, words } from './kit';
import { Card } from './ui';

export const NOTE_KINDS = [['CALL', 'Phone call'], ['MEETING', 'Meeting'], ['WHATSAPP', 'WhatsApp'], ['EMAIL', 'E-mail'], ['PAYMENT_REMINDER', 'Payment reminder'], ['NOTE', 'Note']];
export const whatsapp = (phone) => {
  const digits = (phone || '').replace(/\D/g, '').replace(/^0+/, '');
  return digits.length < 10 ? null : `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
};
export const Contact = ({ phone }) => (phone ? <span className="inline-flex flex-wrap gap-x-3"><a className="text-secondary font-semibold" href={`tel:${phone}`}>{phone}</a>{whatsapp(phone) && <a className="text-secondary font-semibold" href={whatsapp(phone)} target="_blank" rel="noreferrer">WhatsApp</a>}</span> : '-');

/** target: { doctorId } or { customerId } or { leadId } */
export const NoteForm = ({ target, run, onSaved }) => (
  <AutoForm submit="Save note" onSave={async (v) => { const ok = await run(() => apiJson('/api/crm/notes', { method: 'POST', body: { ...target, ...v } }), 'Note saved.'); if (ok) onSaved?.(); return ok; }}
    initial={{ kind: 'CALL' }} fields={[{ name: 'kind', label: 'Type', options: NOTE_KINDS, required: true }, { name: 'followUpOn', label: 'Follow up on', type: 'date', min: isoDay() }, { name: 'note', label: 'What was said', type: 'textarea', maxLength: 2000, required: true }]} />
);

/** Visits, calls and notes, newest first */
export const History = ({ items, target, run }) => (
  <Card title="History">
    <NoteForm target={target} run={run} />
    <ol className="mt-6 border-l-2 border-[#E2E8F0] space-y-4">
      {items.length === 0 && <li className="pl-4 text-sm text-[#64748B]">Nothing yet.</li>}
      {items.map((i) => (
        <li key={i.id} className="pl-4 text-sm"><p className="text-xs text-[#64748B]">{new Date(i.at).toLocaleString('en-IN')}, {i.who}</p>
          <p><strong>{words(i.kind)}</strong> <span className="whitespace-pre-line">{i.note}</span></p>{i.followUpOn && <p className="text-xs text-amber-700">Follow-up {showDate(i.followUpOn)}{i.doneAt && ', done'}</p>}</li>
      ))}
    </ol>
  </Card>
);

export const Facts = ({ rows }) => <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-xs text-[#64748B]">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>;
