"use client";

import { useEffect, useState } from 'react';
import { apiJson } from '../../../utils/api';
import { PAYMENT_MODES, isoDay, money, monthStart } from '../../../utils/billing';
import { downloadCsv } from '../../../utils/csv';
import { Card, Field, Notice, Table, inputCls, plainBtn } from '../../../components/admin/ui';

const INVOICE_COLUMNS = ['number', 'createdAt', 'status', 'title', 'customerName', 'customerGstin', 'placeOfSupply', 'taxable', 'cgst', 'sgst', 'igst', 'roundOff', 'total', 'returned', 'paid'];
const TAX_COLUMNS = ['hsnCode', 'gstRate', 'quantity', 'taxable', 'cgst', 'sgst', 'igst'];
const REGISTER_COLUMNS = ['createdAt', 'number', 'productName', 'prescriptionType', 'batchNumber', 'expiryDate', 'quantity', 'returnedQuantity', 'patientName', 'customerName', 'customerAddress', 'customerDrugLicense', 'prescriber'];

export default function Reports() {
  const [period, setPeriod] = useState({ from: monthStart(), to: isoDay() });
  const [report, setReport] = useState(null);
  const [stock, setStock] = useState(null);
  const [notice, setNotice] = useState(null);
  const fail = (e) => setNotice({ ok: false, text: e.message });

  useEffect(() => { apiJson('/api/reports/stock-value').then(setStock).catch(fail); }, []);
  useEffect(() => {
    if (period.from && period.to) apiJson(`/api/reports/sales?${new URLSearchParams(period)}`).then((r) => { setReport(r); setNotice(null); }).catch(fail);
  }, [period]);

  const range = `${period.from}-to-${period.to}`;
  const exportFrom = (endpoint, name, columns) => () => apiJson(`${endpoint}?${new URLSearchParams(period)}`).then((rows) => {
    downloadCsv(`${name}-${range}`, columns, rows);
    setNotice(rows.length === 500 && name === 'invoices' ? { ok: false, text: 'The file holds the newest 500 invoices. Export shorter periods to get all of them.' } : null);
  }).catch(fail);

  const tiles = report && [
    ['Sales (with tax)', money(report.sales.total), `${report.sales.documents} invoices`],
    ['Returns', money(report.returns.total), `${report.returns.documents} credit notes`],
    ['Estimated margin', money(report.margin), 'before tax, from your purchase prices'],
    ['Stock at cost', stock ? money(stock.cost) : '...', stock ? `${stock.units} units, MRP ${money(stock.mrpValue)}` : ''],
  ];
  return (
    <div className="space-y-6">
      <Notice notice={notice} />
      <div className="flex flex-wrap items-end gap-4">
        <Field label="From"><input type="date" className={inputCls} value={period.from} onChange={(e) => setPeriod({ ...period, from: e.target.value })} /></Field>
        <Field label="To"><input type="date" className={inputCls} value={period.to} onChange={(e) => setPeriod({ ...period, to: e.target.value })} /></Field>
        <button className={plainBtn} onClick={exportFrom('/api/invoices', 'invoices', INVOICE_COLUMNS)}>Invoices (CSV)</button>
        <button className={plainBtn} onClick={exportFrom('/api/reports/prescription-register', 'prescription-register', REGISTER_COLUMNS)}>Prescription register (CSV)</button>
      </div>
      {report && (
        <>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {tiles.map(([label, value, hint]) => (
              <div key={label} className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm"><p className="text-sm text-[#64748B] font-medium">{label}</p><p className="text-2xl font-bold mt-1 text-[#0F172A]">{value}</p><p className="text-xs text-[#64748B] mt-1">{hint}</p></div>
            ))}
          </div>
          <Card title="GST by HSN code and rate (sales minus returns)">
            <Table empty="No sales in this period." rows={report.tax.map((r, id) => ({ ...r, id }))} head={['HSN', 'Rate', 'Quantity', 'Taxable', 'CGST', 'SGST', 'IGST']} row={(r) => [r.hsnCode || '-', `${r.gstRate}%`, r.quantity, money(r.taxable), money(r.cgst), money(r.sgst), money(r.igst)]} />
            {report.tax.length > 0 && <button className={`${plainBtn} mt-4`} onClick={() => downloadCsv(`gst-${range}`, TAX_COLUMNS, report.tax)}>Download (CSV)</button>}
          </Card>
          <div className="grid lg:grid-cols-2 gap-6">
            <Card title="Money received, minus refunds"><Table empty="Nothing received." rows={report.payments.map((p) => ({ ...p, id: p.mode }))} head={['By', 'Amount']} row={(p) => [PAYMENT_MODES[p.mode], money(p.amount)]} /></Card>
            <Card title="Best sellers"><Table empty="No sales in this period." rows={report.topProducts.map((p) => ({ ...p, id: p.productName }))} head={['Product', 'Units', 'Value before tax']} row={(p) => [p.productName, p.quantity, money(p.taxable)]} /></Card>
          </div>
        </>
      )}
    </div>
  );
}
