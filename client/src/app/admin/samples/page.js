"use client";

import { useState } from 'react';
import { apiJson } from '../../../utils/api';
import { money, showDate } from '../../../utils/billing';
import { downloadCsv } from '../../../utils/csv';
import { AutoForm, Badge, LinkButton, options, useAction, useApi } from '../../../components/admin/kit';
import { Card, Notice, Table, plainBtn } from '../../../components/admin/ui';

const REGISTER = ['day', 'product', 'batchNumber', 'doctor', 'registrationNumber', 'address', 'quantity', 'givenBy'];

export default function Samples() {
  const [data, reload, error] = useApi('/api/samples');
  const { notice, run } = useAction(reload);
  const [sending, setSending] = useState(null);
  if (!data) return error ? <Notice notice={{ ok: false, text: error }} /> : <p className="text-sm text-[#64748B]">Loading...</p>;
  const post = (id, action, text, body) => run(() => apiJson(`/api/samples/${id}/${action}`, { method: 'POST', body }), text);
  const giveBack = (r) => { const q = Number(window.prompt(`How many of the ${r.remaining} packs came back? They are not put on sale again.`)); if (q) post(r.id, 'return', 'Return saved.', { quantity: q }); };
  const c = data.compliance;
  return (
    <div className="space-y-6">
      <Notice notice={notice} />
      {c && (
        <Card title={`Samples since ${showDate(c.since)}`}>
          <p className="text-sm">Given to doctors: <strong>{money(c.value)}</strong>. Limit: <strong>{money(c.limit)}</strong> (2% of sales of {money(c.sales)}).</p>
          {c.exceeded && <p className="text-sm text-red-600 font-semibold mt-1">The value is above the 2% that the marketing code allows per year (UCPMP 2024, clause 5.1).</p>}
          <p className="text-xs text-[#64748B] mt-2">Valued at the stockist price. Only sales that were invoiced in this system are counted.</p>
          <button className={`${plainBtn} mt-4`} disabled={!c.register.length} onClick={() => downloadCsv('sample-register', REGISTER, c.register)}>Register of samples (CSV)</button>
        </Card>
      )}
      <Card title="Request samples">
        {data.products.length === 0 ? <p className="text-sm text-[#64748B]">No product is released for samples. The office does this under Stock &gt; Products &gt; trade details.</p>
          : <AutoForm submit="Send request" onSave={(v) => run(() => apiJson('/api/samples', { method: 'POST', body: v }), 'Request sent to your manager.')} fields={[{ name: 'productId', label: 'Product', options: options(data.products), id: true, required: true }, { name: 'quantity', label: 'Sample packs', type: 'number', min: 1, step: 1, required: true }, { name: 'purpose', label: 'Purpose', required: true, maxLength: 500 }]} />}
        <p className="text-xs text-[#64748B] mt-4">Samples go only to registered doctors, at most 12 packs of a product per doctor and year, marked &quot;free medical sample - not for sale&quot;. They are handed over during a visit on the page My day.</p>
      </Card>
      {data.mine.length > 0 && <Card title="In my bag"><Table empty="" rows={data.mine} head={['Product', 'Batch', 'Expiry', 'Packs left']} row={(s) => [s.product, s.batchNumber, showDate(s.expiryDate), s.remaining]} /></Card>}
      {sending && <Card title={`Send ${sending.quantity} × ${sending.product} to ${sending.who}`}><AutoForm submit="Send" onCancel={() => setSending(null)} onSave={async (v) => { const ok = await post(sending.id, 'dispatch', 'Samples taken from stock and sent.', v); if (ok) setSending(null); return ok; }} fields={[{ name: 'batchId', label: 'Batch', id: true, required: true, options: data.batches.filter((b) => b.productId === sending.productId && b.quantity >= sending.quantity).map((b) => [b.id, `${b.batchNumber}, ${showDate(b.expiryDate)}, ${b.quantity} in ${b.warehouse}`]) }, { name: 'reference', label: 'Courier or reference', maxLength: 100 }]} /></Card>}
      <Card title="Requests">
        <Table empty="No requests." rows={data.requests} head={['Date', 'Who', 'Product', 'Packs', 'Purpose', 'Batch', 'Status', 'Left', '']} row={(r) => [showDate(r.createdAt), r.who, r.product, r.quantity, r.purpose, r.batchNumber || '-', <span key="s"><Badge value={r.status} /> {r.status === 'REJECTED' && r.decisionNote}</span>, r.status === 'RECEIVED' ? r.remaining : '-',
          <span key="a">{data.office && r.status === 'APPROVED' && <LinkButton onClick={() => setSending(r)}>Send</LinkButton>}{r.status === 'DISPATCHED' && r.userId === data.me && <LinkButton onClick={() => post(r.id, 'received', 'Thank you. You can hand them out now.')}>I have received them</LinkButton>}{data.office && r.status === 'RECEIVED' && r.remaining > 0 && <LinkButton onClick={() => giveBack(r)}>Return</LinkButton>}</span>]} />
      </Card>
    </div>
  );
}
