"use client";

import { useState } from 'react';
import Link from 'next/link';
import { daysFromNow, isoDay, money, showDate } from '../../../utils/billing';
import { downloadCsv } from '../../../utils/csv';
import { whatsapp } from '../../../components/admin/History';
import { Badge, Period, Tabs, useApi, useLater } from '../../../components/admin/kit';
import { useSettings } from '../../../hooks/useSettings';
import { Card, Field, Notice, Table, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const STATUS = { '': 'All', PENDING: 'Waiting for approval', APPROVED: 'Approved', OPEN: 'Open quotations', CONVERTED: 'Used quotations', SUPPLIED: 'Supplied by stockist', CLOSED: 'Closed', REJECTED: 'Rejected', CANCELLED: 'Cancelled' };
const kindOf = (o) => (o.kind === 'QUOTE' ? 'Quotation' : o.supplierId ? `Secondary, by ${o.supplier}` : 'Primary');
const state = (o) => (o.kind === 'ORDER' && !o.supplierId && o.status === 'APPROVED' && Number(o.delivered) > 0 ? (Number(o.delivered) >= Number(o.ordered) ? <Badge value="DELIVERED" /> : <Badge value="PART" label="Partly delivered" />) : <Badge value={o.status} />);

const Orders = () => {
  const [filter, setFilter] = useState({ from: daysFromNow(-30), to: isoDay(), status: '', q: '' });
  const query = useLater(filter);
  const [list, , error] = useApi(`/api/orders?${new URLSearchParams(query)}`);
  return (
    <div className="space-y-5">
      <Notice notice={error && { ok: false, text: error }} />
      <Period value={filter} onChange={setFilter}>
        <Field label="Search"><input className={inputCls} value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} placeholder="Number or customer" /></Field>
        <Field label="Status"><select className={inputCls} value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <button className={plainBtn} disabled={!list?.length} onClick={() => downloadCsv(`orders-${filter.from}-to-${filter.to}`, ['number', 'kind', 'createdAt', 'customer', 'supplier', 'who', 'status', 'ordered', 'delivered', 'taxable', 'gst'], list)}>Download (CSV)</button>
      </Period>
      <Card><Table limit={500} empty="No orders or quotations in this period." rows={list} head={['Number', 'Date', 'Customer', 'Kind', 'By', 'Before tax', 'Status']} row={(o) => [<Link key="n" className="font-semibold text-secondary hover:underline whitespace-nowrap" href={`/admin/orders/${o.id}`}>{o.number}</Link>, showDate(o.createdAt), o.customer, kindOf(o), o.who, money(o.taxable), <span key="s">{state(o)}</span>]} /></Card>
    </div>
  );
};

const Receivables = () => {
  const [list, , error] = useApi('/api/crm/receivables');
  const { brand } = useSettings();
  const reminder = (c) => `${whatsapp(c.phone)}?text=${encodeURIComponent(`Dear ${c.name}, a friendly reminder from ${brand.name}: ${money(c.due)} is open on ${c.invoices} invoice(s), the oldest from ${showDate(c.oldest)}. Thank you.`)}`;
  return (
    <div className="space-y-5">
      <Notice notice={error && { ok: false, text: error }} />
      <Card title="Money to collect"><Table empty="No open invoices." rows={list} head={['Customer', 'Invoices', 'Due', 'Over 30 days', 'Over 60', 'Over 90', 'Oldest', '']} row={(c) => [
        <Link key="n" className="font-semibold text-secondary hover:underline" href={`/admin/customers/${c.id}`}>{c.name}</Link>, c.invoices, <strong key="d">{money(c.due)}</strong>, money(c.over30), money(c.over60), <span key="o" className={c.over90 > 0 ? 'text-red-600 font-semibold' : ''}>{money(c.over90)}</span>, showDate(c.oldest),
        whatsapp(c.phone) ? <a key="w" className="text-secondary font-semibold whitespace-nowrap" target="_blank" rel="noreferrer" href={reminder(c)}>Remind on WhatsApp</a> : '']} /></Card>
    </div>
  );
};

export default function OrdersPage() {
  const [tab, setTab] = useState('orders');
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4"><Tabs tabs={{ orders: 'Orders and quotations', due: 'Money to collect' }} value={tab} onChange={setTab} /><Link href="/admin/orders/new" className={primaryBtn}>New order or quotation</Link></div>
      {tab === 'orders' ? <Orders /> : <Receivables />}
    </div>
  );
}
