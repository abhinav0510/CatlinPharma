"use client";

import { useState } from 'react';
import { apiJson } from '../../../utils/api';
import { daysFromNow, isoDay, money, showDate } from '../../../utils/billing';
import { downloadCsv } from '../../../utils/csv';
import { AutoForm, Badge, Documents, LinkButton, Period, Tabs, uploadDocument, useAction, useApi, words } from '../../../components/admin/kit';
import { Card, Field, Notice, Table, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const KINDS = { TRAVEL: 'Own vehicle', PUBLIC_TRANSPORT: 'Bus, train, taxi', DAILY_ALLOWANCE: 'Daily allowance', ACCOMMODATION: 'Accommodation', COMMUNICATION: 'Phone and internet', OTHER: 'Other business expense' };
const LEAVES = [['CASUAL', 'Casual'], ['SICK', 'Sick'], ['EARNED', 'Earned'], ['UNPAID', 'Unpaid']];

const ExpenseForm = ({ kmRate, run }) => {
  const [kind, setKind] = useState('TRAVEL');
  const [km, setKm] = useState('');
  const travel = kind === 'TRAVEL';
  const save = async (e) => {
    e.preventDefault();
    const form = e.currentTarget, data = new FormData(form), f = Object.fromEntries(data);
    const body = { day: f.day, kind, fromPlace: f.fromPlace, toPlace: f.toPlace, distanceKm: f.distanceKm ? Number(f.distanceKm) : null, amount: f.amount ? Number(f.amount) : null, note: f.note };
    const files = data.getAll('receipt').filter((x) => x.size);
    const ok = await run(async () => {
      const { id } = await apiJson('/api/claims/expenses', { method: 'POST', body });
      try { for (const file of files) await uploadDocument('EXPENSE', id, file); } catch (err) { throw new Error(`The claim was sent, but without the receipt: ${err.message} Add it in the list below.`); }
    }, 'Claim sent to your manager.');
    if (ok) { form.reset(); setKm(''); }
  };
  return (
    <form onSubmit={save} className="space-y-4">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Field label="Type"><select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Day *"><input name="day" type="date" required min={daysFromNow(-60)} max={isoDay()} defaultValue={isoDay()} className={inputCls} /></Field>
        {['TRAVEL', 'PUBLIC_TRANSPORT'].includes(kind) && <><Field label="From *"><input name="fromPlace" required maxLength={100} className={inputCls} /></Field><Field label="To *"><input name="toPlace" required maxLength={100} className={inputCls} /></Field></>}
        {travel ? <Field label={`Distance in km * (${money(kmRate)} per km)`}><input name="distanceKm" type="number" min="0.1" step="0.1" required value={km} onChange={(e) => setKm(e.target.value)} className={inputCls} /></Field> : <Field label="Amount *"><input name="amount" type="number" min="0.01" step="0.01" required className={inputCls} /></Field>}
        <Field label={kind === 'OTHER' ? 'What for *' : 'Note'}><input name="note" required={kind === 'OTHER'} maxLength={500} className={inputCls} /></Field>
        <Field label="Receipts (PDF, JPG, PNG)"><input name="receipt" type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="text-sm" /></Field>
      </div>
      {travel && km > 0 && <p className="text-sm">Amount: <strong>{money(km * kmRate)}</strong></p>}
      <p className="text-xs text-[#64748B]">Gifts, hospitality or payments for doctors cannot be claimed: the marketing code (UCPMP 2024) does not allow them.</p>
      <button className={primaryBtn}>Send claim</button>
    </form>
  );
};

export default function Claims() {
  const [tab, setTab] = useState('expenses');
  const [period, setPeriod] = useState({ from: daysFromNow(-60), to: daysFromNow(60) });
  const [data, reload, error] = useApi(`/api/claims?${new URLSearchParams(period)}`);
  const { notice, run } = useAction(reload);
  const [files, setFiles] = useState(null);
  const remove = (type, id) => window.confirm('Take this request back?') && run(() => apiJson(`/api/claims/${type}/${id}`, { method: 'DELETE' }), 'Taken back.');
  const pay = (e) => { const reference = window.prompt(`Payment reference for ${money(e.amount)} to ${e.who}`); if (reference) run(() => apiJson(`/api/claims/expenses/${e.id}/paid`, { method: 'POST', body: { reference } }), 'Marked as paid.'); };
  const mine = (x) => x.userId === data.me && x.status === 'SUBMITTED';
  return (
    <div className="space-y-6">
      <Notice notice={notice || (error && { ok: false, text: error })} />
      <Tabs tabs={{ expenses: 'Expenses', leaves: 'Leave' }} value={tab} onChange={setTab} />
      <Period value={period} onChange={setPeriod}>{data?.expenses.length > 0 && tab === 'expenses' && <button className={plainBtn} onClick={() => downloadCsv(`expenses-${period.from}-to-${period.to}`, ['day', 'who', 'kind', 'fromPlace', 'toPlace', 'distanceKm', 'amount', 'note', 'status', 'paymentReference'], data.expenses)}>Download (CSV)</button>}</Period>
      {data && tab === 'expenses' && (
        <>
          <Card title="Claim an expense"><ExpenseForm kmRate={data.kmRate} run={run} /></Card>
          <Card title="Expenses">
            {files && <div className="mb-5 p-4 bg-[#FAFBFD] rounded-xl"><p className="text-sm font-semibold mb-2">Receipts for {money(files.amount)}, {showDate(files.day)}</p><Documents key={files.id} type="EXPENSE" id={files.id} editable={mine(files)} /><button className="text-secondary text-sm font-semibold mt-2" onClick={() => setFiles(null)}>Close</button></div>}
            <Table empty="No expenses in this period." rows={data.expenses} head={['Day', 'Who', 'Type', 'Details', 'Amount', 'Status', '']} row={(e) => [showDate(e.day), e.who, KINDS[e.kind], [e.fromPlace && `${e.fromPlace} to ${e.toPlace}`, e.distanceKm && `${e.distanceKm} km`, e.note, e.decisionNote && `(${e.decisionNote})`, e.paymentReference && `Ref. ${e.paymentReference}`].filter(Boolean).join(', ') || '-', money(e.amount),
              <Badge key="s" value={e.status} />, <span key="a" className="whitespace-nowrap"><LinkButton onClick={() => setFiles(e)}>Receipts ({e.receipts})</LinkButton>{mine(e) && <LinkButton red onClick={() => remove('expenses', e.id)}>Take back</LinkButton>}{data.finance && e.status === 'APPROVED' && <LinkButton onClick={() => pay(e)}>Mark as paid</LinkButton>}</span>]} />
          </Card>
        </>
      )}
      {data && tab === 'leaves' && (
        <>
          <Card title="Ask for leave"><AutoForm submit="Send request" onSave={(v) => run(() => apiJson('/api/claims/leaves', { method: 'POST', body: v }), 'Request sent to your manager.')} fields={[{ name: 'kind', label: 'Type', options: LEAVES, required: true }, { name: 'fromDay', label: 'First day', type: 'date', required: true }, { name: 'toDay', label: 'Last day', type: 'date', required: true }, { name: 'reason', label: 'Reason', required: true, wide: true, maxLength: 500 }]} /></Card>
          <Card title="Leave"><Table empty="No leave in this period." rows={data.leaves} head={['Who', 'Type', 'From', 'To', 'Reason', 'Status', '']} row={(l) => [l.who, words(l.kind), showDate(l.fromDay), showDate(l.toDay), l.reason, <span key="s"><Badge value={l.status} /> {l.decisionNote}</span>, mine(l) ? <LinkButton key="x" red onClick={() => remove('leaves', l.id)}>Take back</LinkButton> : '']} /></Card>
        </>
      )}
    </div>
  );
}
