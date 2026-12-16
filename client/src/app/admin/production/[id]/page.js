"use client";

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiJson } from '../../../../utils/api';
import { BATCH_STATUS, money, showDate } from '../../../../utils/billing';
import { useSettings } from '../../../../hooks/useSettings';
import { Card, Field, Notice, Table, inputCls, plainBtn, primaryBtn } from '../../../../components/admin/ui';
import { rolesOf } from '../../../../components/admin/roles';

const time = (value) => value && new Date(value).toLocaleString('en-IN');

export default function ProductionBatch() {
  const { id } = useParams();
  const { brand } = useSettings();
  const [data, setData] = useState(null);
  const [role, setRole] = useState('');
  const [lots, setLots] = useState([]);
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => Promise.all([apiJson(`/api/production/batches/${id}`), apiJson('/api/production')])
    .then(([detail, all]) => { setData(detail); setLots(all.usableLots); })
    .catch((e) => setNotice({ ok: false, text: e.message })), [id]);
  useEffect(() => {
    load();
    apiJson('/api/account').then((a) => setRole(rolesOf(a))).catch(() => {});
  }, [load]);

  const send = (action, body, text) => async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    try {
      await apiJson(`/api/production/batches/${id}/${action}`, { method: 'POST', body: body(f, e.nativeEvent.submitter?.value) });
      setNotice({ ok: true, text });
      form.reset();
      load();
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    }
  };

  if (!data) return notice ? <Notice notice={notice} /> : <p className="text-sm text-[#64748B]">Loading...</p>;
  const { batch: b, materials } = data;
  const isAdmin = ['ROLE_ADMIN', 'ROLE_SUPER_ADMIN'].some((r) => role.includes(r));
  const running = b.status === 'IN_PRODUCTION' && (isAdmin || role.includes('ROLE_PRODUCTION'));
  const cost = materials.reduce((sum, m) => sum + m.quantity * m.unitCost, 0);
  const facts = [
    ['Product', b.productName], ['Batch number', b.batchNumber], ['Manufactured', showDate(b.mfgDate)], ['Expiry', showDate(b.expiryDate)],
    ['Planned packs', b.plannedQuantity], ['Produced packs', b.producedQuantity ?? '-'], ['Yield', b.producedQuantity ? `${((b.producedQuantity / b.plannedQuantity) * 100).toFixed(1)}%` : '-'],
    ['MRP / retailer / stockist', [b.mrp, b.tradePrice, b.stockistPrice].map((p) => (p ? money(p) : '-')).join(' / ')],
    ['Material cost', `${money(cost)}${b.producedQuantity ? `, ${money(cost / b.producedQuantity)} per pack` : ''}`], ['Status', BATCH_STATUS[b.status][0]], ['Test report', b.testReference || '-'],
  ];
  const steps = [['Started', b.startedBy, b.startedAt], ['Finished', b.finishedBy, b.finishedAt, b.productionNote], [b.status === 'REJECTED' ? 'Rejected' : 'Released', b.decidedBy, b.decidedAt, b.decisionNote]].filter((s) => s[1]);

  return (
    <div className="space-y-6 max-w-5xl print:max-w-none">
      <div className="print:hidden space-y-6">
        <Notice notice={notice} />
        <button className={plainBtn} onClick={() => window.print()}>Print</button>
        {running && (
          <>
            <Card title="Issue more material">
              <form className="grid sm:grid-cols-3 gap-4 items-end" onSubmit={send('materials', (f) => [{ lotId: Number(f.lotId), quantity: Number(f.quantity) }], 'Material issued.')}>
                <Field label="Lot"><select name="lotId" required defaultValue="" className={inputCls}><option value="" disabled>Choose...</option>{lots.map((l) => <option key={l.id} value={l.id}>{l.materialName}, lot {l.lotNumber}, {l.quantity} {l.unit} left</option>)}</select></Field>
                <Field label="Quantity"><input name="quantity" type="number" min="0.001" step="0.001" required className={inputCls} /></Field>
                <button className={plainBtn}>Issue</button>
              </form>
            </Card>
            <Card title="Production finished">
              <form className="grid sm:grid-cols-3 gap-4 items-end" onSubmit={send('output', (f) => ({ quantity: Number(f.quantity), note: f.note }), 'Sent to quality.')}>
                <Field label="Packs produced"><input name="quantity" type="number" min="1" required className={inputCls} /></Field>
                <Field label="Note, e.g. reason for a loss"><input name="note" maxLength={500} className={inputCls} /></Field>
                <button className={primaryBtn}>Send to quality</button>
              </form>
            </Card>
          </>
        )}
        {b.status === 'QC_PENDING' && (isAdmin || role.includes('ROLE_QUALITY')) && (
          <Card title="Quality decision">
            <form className="grid sm:grid-cols-3 gap-4 items-end" onSubmit={send('decision', (f, button) => ({ approved: button === 'yes', reference: f.reference, note: f.note }), 'Decision saved.')}>
              <Field label="Test report no. (needed to release)"><input name="reference" maxLength={100} className={inputCls} /></Field>
              <Field label="Note (needed to reject)"><input name="note" maxLength={500} className={inputCls} /></Field>
              <div className="flex gap-3"><button value="yes" className={primaryBtn}>Release for sale</button><button value="no" className={`${plainBtn} text-red-600`}>Reject</button></div>
            </form>
            <p className="text-xs text-[#64748B] mt-3">The person who recorded the production cannot release the batch.</p>
          </Card>
        )}
      </div>
      <Card title={`${brand.name}: batch ${b.batchNumber}`}>
        <dl className="grid sm:grid-cols-2 print:grid-cols-2 gap-x-8 text-sm">
          {facts.map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-2 border-b border-[#E2E8F0]"><dt className="text-[#64748B]">{label}</dt><dd className="font-semibold text-right">{value}</dd></div>)}
        </dl>
        <h3 className="font-bold mt-8 mb-2">Materials used</h3>
        <Table empty="None." rows={materials} head={['Material', 'Lot', 'Supplier', 'Quantity', 'Issued by', 'Time']} row={(m) => [m.materialName, m.lotNumber, m.supplier, `${m.quantity} ${m.unit}`, m.issuedBy, time(m.issuedAt)]} />
        <h3 className="font-bold mt-8 mb-2">Steps</h3>
        <Table empty="" rows={steps.map((s, stepId) => ({ id: stepId, s }))} head={['Step', 'By', 'Time', 'Note']} row={({ s }) => [s[0], s[1], time(s[2]), s[3] || '-']} />
      </Card>
    </div>
  );
}
