"use client";

import { useState } from 'react';
import Link from 'next/link';
import { apiJson } from '../../../utils/api';
import { LinkButton, openDocument, useAction, useApi } from '../../../components/admin/kit';
import { Card, Notice, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const Files = ({ type, id, run }) => {
  const [files] = useApi(`/api/documents/${type}/${id}`);
  return files?.map((f) => <LinkButton key={f.id} onClick={() => run(() => openDocument(f.id))}>Open {f.title}</LinkButton>) || null;
};
const WITH_FILES = { EXPENSE: 'EXPENSE', EXPENSE_FINANCE: 'EXPENSE', MATERIAL: 'MATERIAL', CUSTOMER: 'CUSTOMER' };
/** Where to look before deciding */
const details = (a) => ({ ORDER: `/admin/orders/${a.id}`, CUSTOMER: `/admin/customers/${a.id}`, DAY: `/admin/visits?user=${a.userId}`, PLAN: `/admin/plan?user=${a.userId}` }[a.kind]);

export default function Approvals() {
  const [list, reload, error] = useApi('/api/approvals');
  const { notice, run } = useAction(reload);
  const [only, setOnly] = useState('');
  const [rejecting, setRejecting] = useState(null);
  if (!list) return error ? <Notice notice={{ ok: false, text: error }} /> : <p className="text-sm text-[#64748B]">Loading...</p>;

  const decide = (a, approve, note) => run(() => apiJson(`/api/approvals/${a.kind}/${a.id}`, { method: 'POST', body: { approve, note } }), `${a.label} ${approve ? 'approved' : 'rejected'}: ${a.title}`);
  const kinds = [...new Map(list.map((a) => [a.kind, a.label]))];
  const shown = list.filter((a) => !only || a.kind === only);
  return (
    <div className="space-y-5">
      <Notice notice={notice} />
      {kinds.length > 1 && <select aria-label="Show" className={`${inputCls} !w-auto`} value={only} onChange={(e) => setOnly(e.target.value)}><option value="">Everything ({list.length})</option>{kinds.map(([k, l]) => <option key={k} value={k}>{l} ({list.filter((a) => a.kind === k).length})</option>)}</select>}
      {shown.length === 0 && <Card><p className="text-sm text-[#64748B]">Nothing is waiting for your decision. Requests that you made yourself are decided by somebody else.</p></Card>}
      {shown.map((a) => {
        const key = `${a.kind}-${a.id}`;
        return (
          <Card key={key}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 grow basis-64 text-sm space-y-1">
                <p className="text-xs font-semibold text-[#64748B]">{a.label}, {a.who || 'unknown'}, {new Date(a.at).toLocaleString('en-IN')}</p>
                <p className="font-bold text-[#0F172A] text-base">{a.title}</p>
                <p className="text-[#475569] whitespace-pre-line">{a.detail}</p>
                <p>{details(a) && <Link className="text-secondary font-semibold mr-4" href={details(a)}>Details</Link>}{WITH_FILES[a.kind] && <Files type={WITH_FILES[a.kind]} id={a.id} run={run} />}</p>
              </div>
              {rejecting !== key && <div className="flex gap-3"><button className={primaryBtn} onClick={() => decide(a, true)}>Approve</button><button className={plainBtn} onClick={() => setRejecting(key)}>Reject</button></div>}
            </div>
            {rejecting === key && (
              <form className="flex flex-wrap gap-3 mt-4" onSubmit={async (e) => { e.preventDefault(); if (await decide(a, false, new FormData(e.currentTarget).get('note'))) setRejecting(null); }}>
                <input name="note" required autoFocus maxLength={500} aria-label="Reason" placeholder="Reason (the person sees it)" className={`${inputCls} grow basis-60 !w-auto`} />
                <button className={`${primaryBtn} !bg-red-600`}>Reject</button><button type="button" className={plainBtn} onClick={() => setRejecting(null)}>Back</button>
              </form>
            )}
          </Card>
        );
      })}
    </div>
  );
}
