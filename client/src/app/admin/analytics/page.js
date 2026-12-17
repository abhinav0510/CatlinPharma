"use client";

import { useState } from 'react';
import { CUSTOMER_TYPES, isoDay, money, quarterStart } from '../../../utils/billing';
import { downloadCsv } from '../../../utils/csv';
import ColumnChart from '../../../components/admin/ColumnChart';
import { Period, useApi, words } from '../../../components/admin/kit';
import { Card, Notice, Table, plainBtn } from '../../../components/admin/ui';

const percent = (part, whole) => (Number(whole) > 0 ? `${Math.round((Number(part) / Number(whole)) * 100)}%` : '-');
const COVERAGE = { DOCTOR: 'Doctors', CHEMIST: 'Chemists', STOCKIST: 'Stockists', INSTITUTION: 'Hospitals, clinics, institutions' };
const ORDERS = { QUOTE: 'Quotations (turned into orders)', PRIMARY: 'Primary orders (approved)', SECONDARY: 'Secondary orders (approved)' };
const monthName = (m) => new Date(`${m}-01T00:00`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });

export default function Analytics() {
  const [period, setPeriod] = useState({ from: quarterStart(), to: isoDay() });
  const [r, , error] = useApi(`/api/analytics?${new URLSearchParams(period)}`);
  const csv = (name, rows) => <button className={`${plainBtn} mt-4`} onClick={() => downloadCsv(`${name}-${period.from}-to-${period.to}`, Object.keys(rows[0]).filter((k) => k !== 'id'), rows)}>Download (CSV)</button>;
  const t = r?.totals;
  return (
    <div className="space-y-6">
      <Period value={period} onChange={setPeriod} />
      {error && <Notice notice={{ ok: false, text: error }} />}
      {!r && !error && <p className="text-sm text-[#64748B]">Loading...</p>}
      {r && (
        <>
          <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
            {[['Primary sales', money(t.primarySales), 'our invoices minus returns, before tax'], ['Secondary sales', money(t.secondarySales), 'as reported by stockists, whole months'], ['Money due today', money(t.due), 'all open invoices of customers'], ['New customers', t.newCustomers, 'added and approved'], ['Expenses', money(t.expenses), 'approved or paid']].map(([label, value, hint]) => (
              <div key={label} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm"><p className="text-sm text-[#64748B] font-medium">{label}</p><p className="text-xl font-bold mt-1 text-[#0F172A]">{value}</p><p className="text-xs text-[#64748B] mt-1">{hint}</p></div>
            ))}
          </div>
          <Card title="Sales per month">
            {r.trend.length === 0 ? <p className="text-sm text-[#64748B]">No sales in this period.</p> : <>
              <ColumnChart names={['Primary', 'Secondary']} format={money} rows={r.trend.map((m) => ({ id: m.id, label: monthName(m.month), values: [m.primarySales, m.secondarySales] }))} />
              <details className="mt-4 text-sm"><summary className="cursor-pointer text-secondary font-semibold">Show as a table</summary><Table rows={r.trend} head={['Month', 'Primary', 'Secondary']} row={(m) => [monthName(m.month), money(m.primarySales), money(m.secondarySales)]} /></details>
            </>}
            <p className="text-xs text-[#64748B] mt-3">Primary = company to stockist. Secondary = stockist to shops. They describe the same goods twice, so they are never added together.</p>
          </Card>
          {r.reps && (
            <Card title="Field team">
              <Table empty="No field staff yet." rows={r.reps} head={['Name', 'Territory', 'Days', 'Visits', 'Per day', 'Doctor visits / target', 'Plan done', 'Warnings', 'Sales', 'Sales target', 'Reached', 'Expenses']} row={(p) => [
                <strong key="n">{p.name}</strong>, p.territory || '-', p.days, p.visits, p.days ? (p.visits / p.days).toFixed(1) : '-', `${p.doctorVisits} / ${p.doctorTarget ? Number(p.doctorTarget) : '-'}`, `${percent(p.plannedDone, p.planned)} (${Number(p.plannedDone)}/${p.planned})`, p.warnings,
                money(p.sales), p.salesTarget ? money(p.salesTarget) : '-', percent(p.sales, p.salesTarget), money(p.expenses)]} />
              {r.reps.length > 0 && csv('field-team', r.reps)}
              <p className="text-xs text-[#64748B] mt-3">Sales count for the representative who was assigned to the customer on the day of the invoice. Targets are those of the whole months in the period.</p>
            </Card>
          )}
          <div className="grid lg:grid-cols-2 gap-6">
            {r.coverage && <Card title="Coverage"><Table empty="" rows={r.coverage} head={['', 'Active', 'Visited', 'Coverage']} row={(c) => [COVERAGE[c.id], c.total, Number(c.visited), percent(c.visited, c.total)]} /></Card>}
            {r.dcr && <Card title="Day reports"><dl className="grid grid-cols-2 gap-y-2 text-sm">{[['Working days', r.dcr.days], ['Approved', r.dcr.approved], ['Waiting', r.dcr.waiting], ['Sent back', r.dcr.rejected], ['Not sent', r.dcr.missing]].map(([k, v]) => <div key={k} className="contents"><dt className="text-[#64748B]">{k}</dt><dd className="font-semibold">{Number(v)}</dd></div>)}</dl></Card>}
            <Card title="Orders and quotations"><Table empty="None in this period." rows={r.orders} head={['', 'Number', 'Value', 'Success', 'Lost']} row={(o) => [ORDERS[o.id], o.total, money(o.value), percent(o.won, o.total), Number(o.lost)]} /></Card>
            <Card title="Leads"><Table empty="None in this period." rows={r.leads} head={['Stage', 'Number', 'Expected value']} row={(l) => [words(l.id), l.total, money(l.value)]} /></Card>
          </div>
          <Card title="Products">
            <Table empty="No sales in this period." rows={r.products} head={['Product', 'Primary units', 'Primary sales', 'Secondary units', 'Secondary sales']} row={(p) => [p.name, p.primaryUnits, money(p.primarySales), p.secondaryUnits, money(p.secondarySales)]} />
            {r.products.length > 0 && csv('products', r.products)}
          </Card>
          <div className="grid lg:grid-cols-2 gap-6">
            <Card title="Zones to territories"><Table empty="No sales with a territory. Enter the territory of your customers." rows={r.territories} head={['Area', 'Level', 'Primary', 'Secondary']} row={(x) => [x.name, x.level, money(x.primarySales), money(x.secondarySales)]} /><p className="text-xs text-[#64748B] mt-3">A zone contains the sales of everything below it.</p></Card>
            <Card title="Largest customers"><Table empty="No sales in this period." rows={r.customers} head={['Customer', 'Type', 'Primary sales']} row={(c) => [c.name, CUSTOMER_TYPES[c.type], money(c.primarySales)]} /></Card>
            {r.expenses && <Card title="Expenses claimed"><Table empty="None in this period." rows={r.expenses} head={['Type', 'Claims', 'Amount']} row={(e) => [words(e.id), e.claims, money(e.amount)]} /></Card>}
          </div>
        </>
      )}
    </div>
  );
}
