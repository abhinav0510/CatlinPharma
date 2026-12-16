"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { apiJson } from '../../../utils/api';
import { BATCH_STATUS, LOT_STATUS, isoDay, showDate } from '../../../utils/billing';
import { Card, Field, Notice, Table, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';
import { rolesOf } from '../../../components/admin/roles';
import Recall from './Recall';

const TABS = { batches: 'Batches', start: 'Start a batch', lots: 'Material lots', receive: 'Receive material', materials: 'Materials', recall: 'Recall' };
const RECORDS = ['start', 'receive']; // not for the quality role
const UNITS = ['kg', 'g', 'mg', 'L', 'ml', 'pcs'];
const toNumber = (value) => (value === '' || value === undefined ? null : Number(value));
const fields = (e) => Object.fromEntries(new FormData(e.currentTarget));

const Badge = ({ map, value }) => {
  const [label, style] = map[value];
  return <span className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${style}`}>{label}</span>;
};

const StartBatch = ({ data, onSave }) => {
  const [rows, setRows] = useState([{ key: 1, lotId: '', quantity: '' }]);
  const change = (key, part) => setRows(rows.map((r) => (r.key === key ? { ...r, ...part } : r)));
  const submit = async (e) => {
    e.preventDefault();
    const f = fields(e);
    await onSave({
      productId: Number(f.productId), batchNumber: f.batchNumber, mfgDate: f.mfgDate, expiryDate: f.expiryDate, plannedQuantity: Number(f.plannedQuantity),
      mrp: toNumber(f.mrp), tradePrice: toNumber(f.tradePrice), stockistPrice: toNumber(f.stockistPrice),
      materials: rows.map((r) => ({ lotId: Number(r.lotId), quantity: Number(r.quantity) })),
    });
  };
  return (
    <Card title="Start a production batch">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Product *"><select name="productId" required defaultValue="" className={inputCls}><option value="" disabled>Choose...</option>{data.products.map((p) => <option key={p.id} value={p.id}>{p.name} {p.packSize}</option>)}</select></Field>
          <Field label="Batch number *"><input name="batchNumber" required maxLength={50} className={inputCls} /></Field>
          <Field label="Manufacturing date *"><input name="mfgDate" type="date" required max={isoDay()} defaultValue={isoDay()} className={inputCls} /></Field>
          <Field label="Expiry date * (last day of the printed month)"><input name="expiryDate" type="date" required min={isoDay()} className={inputCls} /></Field>
          <Field label="Planned packs *"><input name="plannedQuantity" type="number" min="1" required className={inputCls} /></Field>
          <Field label="MRP per pack *"><input name="mrp" type="number" min="0.01" step="0.01" required className={inputCls} /></Field>
          <Field label="Retailer price (PTR), before GST"><input name="tradePrice" type="number" min="0.01" step="0.01" className={inputCls} /></Field>
          <Field label="Stockist price (PTS), before GST"><input name="stockistPrice" type="number" min="0.01" step="0.01" className={inputCls} /></Field>
        </div>
        <div className="space-y-3">
          <p className="text-sm font-semibold text-[#334155]">Materials issued (only lots approved by quality are listed)</p>
          {rows.map((r, i) => (
            <div key={r.key} className="flex gap-3 items-center">
              <select aria-label={`Material ${i + 1}`} required className={inputCls} value={r.lotId} onChange={(e) => change(r.key, { lotId: e.target.value })}>
                <option value="" disabled>Choose a lot...</option>
                {data.usableLots.filter((l) => String(l.id) === r.lotId || !rows.some((o) => o.lotId === String(l.id))).map((l) => <option key={l.id} value={l.id}>{l.materialName}, lot {l.lotNumber}, {l.quantity} {l.unit} left{l.expiryDate ? `, exp. ${showDate(l.expiryDate)}` : ''}</option>)}
              </select>
              <input aria-label={`Quantity of material ${i + 1}`} type="number" required min="0.001" step="0.001" placeholder="Quantity" className={`${inputCls} !w-32`} value={r.quantity} onChange={(e) => change(r.key, { quantity: e.target.value })} />
              <button type="button" aria-label={`Remove material ${i + 1}`} disabled={rows.length === 1} onClick={() => setRows(rows.filter((o) => o.key !== r.key))} className="p-2 text-red-600 disabled:opacity-30"><span className="material-symbols-outlined block text-lg">delete</span></button>
            </div>
          ))}
          <button type="button" className={plainBtn} onClick={() => setRows([...rows, { key: Math.max(...rows.map((r) => r.key)) + 1, lotId: '', quantity: '' }])}>Add material</button>
        </div>
        <button className={primaryBtn}>Start batch</button>
      </form>
    </Card>
  );
};

export default function Production() {
  const [tab, setTab] = useState('batches');
  const [data, setData] = useState(null);
  const [role, setRole] = useState('');
  const [deciding, setDeciding] = useState(null);
  const [notice, setNotice] = useState(null);
  const load = useCallback(() => apiJson('/api/production').then(setData).catch((e) => setNotice({ ok: false, text: e.message })), []);
  useEffect(() => {
    load();
    apiJson('/api/account').then((a) => setRole(rolesOf(a))).catch(() => {});
  }, [load]);

  const run = async (endpoint, body, text) => {
    try {
      await apiJson(`/api/production${endpoint}`, { method: 'POST', body });
      setNotice({ ok: true, text });
      await load();
      return true;
    } catch (e) {
      setNotice({ ok: false, text: e.message });
      return false;
    }
  };
  if (!data) return notice ? <Notice notice={notice} /> : <p className="text-sm text-[#64748B]">Loading...</p>;
  const isAdmin = ['ROLE_ADMIN', 'ROLE_SUPER_ADMIN'].some((r) => role.includes(r));
  const mayDecide = isAdmin || role.includes('ROLE_QUALITY');
  const mayRecord = isAdmin || role.includes('ROLE_PRODUCTION');

  const receive = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = fields(e);
    if (await run('/lots', { ...f, materialId: Number(f.materialId), receivedQuantity: Number(f.receivedQuantity), unitCost: toNumber(f.unitCost), expiryDate: f.expiryDate || null }, `Lot ${f.lotNumber.toUpperCase()} is in quarantine until quality approves it.`)) form.reset();
  };
  const addMaterial = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = fields(e);
    if (await run('/materials', { ...f, reorderLevel: toNumber(f.reorderLevel) }, `${f.name} added.`)) form.reset();
  };
  const decide = async (e) => {
    e.preventDefault();
    const approved = e.nativeEvent.submitter.value === 'yes';
    const f = fields(e);
    if (await run(`/lots/${deciding.id}/decision`, { approved, reference: f.reference, note: f.note }, `Lot ${deciding.lotNumber} ${approved ? 'approved' : 'rejected'}.`)) setDeciding(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist">
        {Object.entries(TABS).filter(([key]) => mayRecord || !RECORDS.includes(key)).map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`px-4 py-2 rounded-full text-sm font-semibold ${tab === key ? 'bg-primary text-white' : 'bg-white border border-[#E2E8F0] text-[#475569]'}`}>{label}</button>
        ))}
      </div>
      <Notice notice={notice} />

      {tab === 'batches' && (
        <Card>
          <Table empty="No production batches yet." rows={data.batches} head={['Batch', 'Product', 'Made on', 'Expiry', 'Planned', 'Produced', 'Status']} row={(b) => [
            <Link key="b" href={`/admin/production/${b.id}`} className="font-semibold text-secondary hover:underline">{b.batchNumber}</Link>, b.productName, showDate(b.mfgDate), showDate(b.expiryDate),
            b.plannedQuantity, b.producedQuantity ? `${b.producedQuantity} (${Math.round((b.producedQuantity / b.plannedQuantity) * 1000) / 10}%)` : '-', <Badge key="s" map={BATCH_STATUS} value={b.status} />,
          ]} />
        </Card>
      )}

      {tab === 'start' && <StartBatch data={data} onSave={async (body) => { if (await run('/batches', body, `Batch ${body.batchNumber.toUpperCase()} started.`)) setTab('batches'); }} />}

      {tab === 'lots' && (
        <>
          {deciding && (
            <Card title={`Quality decision: ${deciding.materialName}, lot ${deciding.lotNumber}`}>
              <form onSubmit={decide} className="grid sm:grid-cols-3 gap-4 items-end">
                <Field label="Test report no. (needed to approve)"><input name="reference" maxLength={100} className={inputCls} /></Field>
                <Field label="Note (needed to reject)"><input name="note" maxLength={500} className={inputCls} /></Field>
                <div className="flex flex-wrap gap-3"><button value="yes" className={primaryBtn}>Approve</button><button value="no" className={`${plainBtn} text-red-600`}>Reject</button><button type="button" className={plainBtn} onClick={() => setDeciding(null)}>Close</button></div>
              </form>
            </Card>
          )}
          <Card>
            <Table empty="No material received yet." rows={data.lots} head={['Material', 'Lot', 'Supplier', 'Received', 'Expiry', 'Left', 'Status', 'Report', '']} row={(l) => [
              <span key="m" className="font-semibold text-[#0F172A]">{l.materialName}</span>, l.lotNumber, l.supplier, showDate(l.receivedAt), showDate(l.expiryDate) || '-', `${l.quantity} of ${l.receivedQuantity} ${l.unit}`,
              <Badge key="s" map={LOT_STATUS} value={l.status} />, l.testReference || l.decisionNote || '-',
              mayDecide && l.status === 'QUARANTINE' ? <button key="d" onClick={() => setDeciding(l)} className="text-secondary font-semibold">Decide</button> : '',
            ]} />
          </Card>
        </>
      )}

      {tab === 'receive' && (
        <Card title="Material received">
          <form onSubmit={receive} className="space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Field label="Material *"><select name="materialId" required defaultValue="" className={inputCls}><option value="" disabled>Choose...</option>{data.materials.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>)}</select></Field>
              <Field label="Supplier's lot number *"><input name="lotNumber" required maxLength={50} className={inputCls} /></Field>
              <Field label="Quantity *"><input name="receivedQuantity" type="number" min="0.001" step="0.001" required className={inputCls} /></Field>
              <Field label="Cost per unit, before GST"><input name="unitCost" type="number" min="0.01" step="0.01" className={inputCls} /></Field>
              <Field label="Supplier *"><input name="supplier" required maxLength={255} className={inputCls} /></Field>
              <Field label="Supplier invoice no."><input name="supplierInvoice" maxLength={100} className={inputCls} /></Field>
              <Field label="Expiry or retest date"><input name="expiryDate" type="date" min={isoDay()} className={inputCls} /></Field>
            </div>
            <button className={primaryBtn}>Put in quarantine</button>
          </form>
        </Card>
      )}

      {tab === 'materials' && (
        <>
          {mayRecord && (
            <Card title="Add a material">
              <form onSubmit={addMaterial} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                <Field label="Name *"><input name="name" required maxLength={255} className={inputCls} /></Field>
                <Field label="Kind"><select name="type" className={inputCls}><option value="RAW">Raw material</option><option value="PACKING">Packing material</option></select></Field>
                <Field label="Unit"><select name="unit" className={inputCls}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></Field>
                <Field label="Warn when stock falls to"><input name="reorderLevel" type="number" min="0" step="0.001" className={inputCls} /></Field>
                <button className={primaryBtn}>Add material</button>
              </form>
            </Card>
          )}
          <Card>
            <Table empty="No materials yet." rows={data.materials} head={['Material', 'Kind', 'Approved and usable', 'Warning level']} row={(m) => [
              <span key="n" className="font-semibold text-[#0F172A]">{m.name}</span>, m.type === 'RAW' ? 'Raw material' : 'Packing material',
              <span key="a" className={m.reorderLevel > 0 && m.available <= m.reorderLevel ? 'text-red-600 font-semibold' : ''}>{m.available} {m.unit}{m.reorderLevel > 0 && m.available <= m.reorderLevel && ' (low)'}</span>, m.reorderLevel || '-',
            ]} />
          </Card>
        </>
      )}

      {tab === 'recall' && <Recall lots={data.lots} mayBlock={mayDecide} />}
    </div>
  );
}
