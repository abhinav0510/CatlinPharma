"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { apiJson } from '../../../utils/api';
import { isoDay, money, monthStart, showDate } from '../../../utils/billing';
import { Card, Field, Notice, Table, inputCls, primaryBtn } from '../../../components/admin/ui';

const due = (i) => (i.status === 'ISSUED' ? i.total - i.returned - i.paid : 0);

const Status = ({ invoice }) => {
  const balance = due(invoice);
  const [text, style] = invoice.status === 'CANCELLED' ? ['Cancelled', 'bg-slate-100 text-slate-600']
    : balance > 0 ? [`Due ${money(balance)}`, 'bg-amber-50 text-amber-700']
      : balance < 0 ? [`Refund ${money(-balance)}`, 'bg-red-50 text-red-700'] : ['Paid', 'bg-green-50 text-green-700'];
  return <span className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${style}`}>{text}</span>;
};

export default function Invoices() {
  const [filter, setFilter] = useState({ from: monthStart(), to: isoDay(), q: '', unpaid: false });
  const [invoices, setInvoices] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => {
    if (!filter.from || !filter.to) return;
    apiJson(`/api/invoices?${new URLSearchParams(filter)}`)
      .then((list) => { setInvoices(list); setNotice(null); })
      .catch((e) => setNotice({ ok: false, text: e.message }));
  }, [filter]);
  useEffect(() => {
    const timer = setTimeout(load, 250); // wait until the user stops typing
    return () => clearTimeout(timer);
  }, [load]);

  const set = (key) => (e) => setFilter({ ...filter, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <div className="space-y-6">
      <Notice notice={notice} />
      <div className="flex flex-wrap items-end gap-4">
        <Field label="From"><input type="date" className={inputCls} value={filter.from} onChange={set('from')} /></Field>
        <Field label="To"><input type="date" className={inputCls} value={filter.to} onChange={set('to')} /></Field>
        <Field label="Search"><input className={inputCls} value={filter.q} onChange={set('q')} placeholder="Number, customer or phone" /></Field>
        <label className="flex items-center gap-2 text-sm pb-2.5"><input type="checkbox" checked={filter.unpaid} onChange={set('unpaid')} /> Only with money due</label>
        <Link href="/admin/billing/new" className={`${primaryBtn} sm:ml-auto`}>New invoice</Link>
      </div>
      <Card>
        <Table empty="No invoices in this period." rows={invoices} head={['Number', 'Date', 'Customer', 'Total', 'Status']} row={(i) => [
          <Link key="n" href={`/admin/billing/${i.id}`} className="font-semibold text-secondary hover:underline whitespace-nowrap">{i.number}</Link>,
          showDate(i.createdAt), i.customerName, money(i.total), <Status key="s" invoice={i} />,
        ]} />
        {invoices?.length === 500 && <p className="text-xs text-[#64748B] mt-4">Only the newest 500 are shown. Choose a shorter period to see the others.</p>}
      </Card>
    </div>
  );
}
