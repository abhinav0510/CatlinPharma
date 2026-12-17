"use client";

import { useState } from 'react';
import Link from 'next/link';
import { apiJson } from '../../../utils/api';
import { CUSTOMER_TYPES, daysFromNow, isoDay, money, quarterStart, showDate } from '../../../utils/billing';
import { downloadCsv } from '../../../utils/csv';
import { Badge, Period, Tabs, useAction, useApi } from '../../../components/admin/kit';
import { Card, Field, Notice, Table, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const monthName = (d) => new Date(`${d}T00:00`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

const Performance = () => {
  const [period, setPeriod] = useState({ from: quarterStart(), to: isoDay() });
  const [list, , error] = useApi(`/api/distributors?${new URLSearchParams(period)}`);
  const soon = daysFromNow(60);
  return (
    <div className="space-y-5">
      <Notice notice={error && { ok: false, text: error }} />
      <Period value={period} onChange={setPeriod}><button className={plainBtn} disabled={!list?.length} onClick={() => downloadCsv(`stockists-${period.from}-to-${period.to}`, ['name', 'type', 'city', 'territory', 'rep', 'primarySales', 'secondarySales', 'due', 'creditLimit', 'lastOrder', 'lastStatement', 'reportedStock', 'drugLicense', 'licenseExpiry'], list)}>Download (CSV)</button></Period>
      <Card>
        <Table empty="No stockists yet. Add them under Customers with the type Stockist, Distributor, Wholesaler or C&F agent." rows={list} head={['Stockist', 'Territory', 'Primary sales', 'Secondary (reported)', 'Due / limit', 'Last order', 'Reported stock', 'Drug licence']} row={(d) => [
          <span key="n"><Link className="font-semibold text-secondary hover:underline" href={`/admin/customers/${d.id}`}>{d.name}</Link><span className="block text-xs text-[#64748B]">{CUSTOMER_TYPES[d.type]}, {d.rep || 'no representative'}</span>{d.status !== 'APPROVED' && <Badge value={d.status} />}</span>, d.territory || '-', money(d.primarySales), money(d.secondarySales),
          <span key="u" className={d.creditLimit > 0 && d.due > d.creditLimit ? 'text-red-600 font-semibold' : ''}>{money(d.due)}{d.creditLimit > 0 && ` / ${money(d.creditLimit)}`}</span>, showDate(d.lastOrder) || 'Never',
          d.lastStatement ? <span key="s">{money(d.reportedStock)}<span className="block text-xs text-[#64748B]">end of {monthName(d.lastStatement)}, reported</span></span> : 'No statement',
          d.drugLicense ? <span key="l" className={d.licenseExpiry && d.licenseExpiry < soon ? 'text-red-600 font-semibold' : ''}>{d.drugLicense}{d.licenseExpiry && `, until ${showDate(d.licenseExpiry)}`}</span> : <span key="l" className="text-red-600">Missing</span>]} />
        <p className="text-xs text-[#64748B] mt-4">Secondary sales and stock are the figures the stockist reported, valued at the retailer price. They are not checked or live.</p>
      </Card>
    </div>
  );
};

const Statement = () => {
  const [customers] = useApi('/api/customers');
  const [customerId, setCustomerId] = useState('');
  const [month, setMonth] = useState(isoDay().slice(0, 7));
  const [rows, reload, error] = useApi(customerId ? `/api/distributors/${customerId}/statements/${month}` : null);
  const { notice, run } = useAction(reload);
  const [typed, setTyped] = useState({});
  const value = (p, key) => typed[p.id]?.[key] ?? p[key] ?? (key === 'received' && p.closing === null ? p.invoiced : null) ?? '';
  const set = (p, key) => (e) => setTyped({ ...typed, [p.id]: { ...typed[p.id], [key]: e.target.value } });
  const choose = (action) => { setTyped({}); action(); };
  const filled = rows?.filter((p) => value(p, 'sold') !== '' && value(p, 'closing') !== '') || [];
  const number = (p, key) => Number(value(p, key)) || 0;
  const save = async () => {
    const ok = await run(() => apiJson('/api/distributors/statements', { method: 'PUT', body: { customerId: Number(customerId), month, lines: filled.map((p) => ({ productId: p.id, ...Object.fromEntries(['opening', 'received', 'sold', 'closing'].map((k) => [k, number(p, k)])) })) } }), (r) => (r.differences ? `Saved. ${r.differences} product(s) do not add up; ask the stockist.` : 'Statement saved.'));
    if (ok) setTyped({});
  };
  return (
    <div className="space-y-5">
      <Notice notice={notice || (error && { ok: false, text: error })} />
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Stockist"><select className={inputCls} value={customerId} onChange={(e) => choose(() => setCustomerId(e.target.value))}><option value="">Choose...</option>{customers?.filter((c) => ['DISTRIBUTOR', 'STOCKIST', 'WHOLESALER', 'CNF'].includes(c.type)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Month"><input type="month" max={isoDay().slice(0, 7)} className={inputCls} value={month} onChange={(e) => e.target.value && choose(() => setMonth(e.target.value))} /></Field>
      </div>
      {rows && (
        <Card title="Stock and sales statement">
          <p className="text-sm text-[#64748B] mb-4">Opening comes from last month&apos;s closing, received from our invoices; correct both if the stockist reports something else. Only products with sold and closing are saved.</p>
          <Table empty="No products." rows={rows} head={['Product', 'Opening', 'Received', 'Sold', 'Closing', 'Check']} row={(p) => {
            const complete = filled.includes(p), off = complete ? number(p, 'opening') + number(p, 'received') - number(p, 'sold') - number(p, 'closing') : 0;
            return [<strong key="n">{p.name}</strong>, ...['opening', 'received', 'sold', 'closing'].map((k) => <input key={k} type="number" min="0" aria-label={`${k} of ${p.name}`} className={`${inputCls} !w-24 !px-2`} value={value(p, k)} onChange={set(p, k)} />), !complete ? '' : off ? <span key="c" className="text-amber-700 font-semibold">{off > 0 ? `${off} missing` : `${-off} too many`}</span> : <span key="c" className="text-green-700">Adds up</span>];
          }} />
          <button className={`${primaryBtn} mt-4`} disabled={!filled.length} onClick={save}>Save statement ({filled.length})</button>
        </Card>
      )}
    </div>
  );
};

export default function Distributors() {
  const [tab, setTab] = useState('performance');
  return <div className="space-y-5"><Tabs tabs={{ performance: 'Performance', statement: 'Enter a statement' }} value={tab} onChange={setTab} />{tab === 'performance' ? <Performance /> : <Statement />}</div>;
}
