"use client";

import { useCallback, useEffect, useState } from 'react';
import { apiJson } from '../../../utils/api';
import { MOVEMENTS, daysFromNow, isoDay, money, showDate } from '../../../utils/billing';
import { Card, Field, Notice, Table, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';
import { Period, useApi, useLater } from '../../../components/admin/kit';

const TABS = { products: 'Products', batches: 'Batches and expiry', receive: 'Goods bought in', warehouses: 'Warehouses', history: 'History' };
const ADJUSTMENTS = ['DAMAGED', 'EXPIRED', 'RETURNED_TO_SUPPLIER', 'COUNT_CORRECTION'];
const number = (value) => (value === '' || value === null ? null : Number(value));

const TradeForm = ({ product, products, packs, divisions, onSave, onCancel }) => (
  <Card title={`Trade details: ${product.name}`}>
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const f = Object.fromEntries(form);
      const names = form.getAll('packName'), units = form.getAll('packUnits');
      onSave({ ...f, sampleAllowed: form.has('sampleAllowed'), ...Object.fromEntries(['gstRate', 'reorderLevel', 'mrp', 'ptr', 'pts', 'divisionId', 'variantOfId'].map((k) => [k, number(f[k])])), packs: names.map((name, i) => ({ name, units: number(units[i]) })).filter((p) => p.name || p.units) });
    }}>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[['brand', 'Brand'], ['genericName', 'Generic name'], ['dosageForm', 'Dosage form (tablet, syrup...)'], ['strength', 'Strength (e.g. 50 mg)'], ['sku', 'SKU / item code']].map(([name, label]) => <Field key={name} label={label}><input name={name} maxLength={name === 'dosageForm' ? 50 : name === 'sku' ? 64 : 100} defaultValue={product[name] || ''} className={inputCls} /></Field>)}
        {[['mrp', 'List MRP'], ['ptr', 'List price retailer (PTR)'], ['pts', 'List price stockist (PTS)']].map(([name, label]) => <Field key={name} label={label}><input name={name} type="number" min="0.01" step="0.01" defaultValue={product[name] ?? ''} className={inputCls} /></Field>)}
        <Field label="Division"><select name="divisionId" defaultValue={product.divisionId || ''} className={inputCls}><option value="">-</option>{divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <Field label="Variant of (other strength or pack)"><select name="variantOfId" defaultValue={product.variantOfId || ''} className={inputCls}><option value="">-</option>{products.filter((p) => p.id !== product.id && !p.variantOfId).map((p) => <option key={p.id} value={p.id}>{p.name} {p.packSize}</option>)}</select></Field>
        <Field label="HSN code (4, 6 or 8 digits)"><input name="hsnCode" pattern="\d{4}(\d{2}){0,2}" maxLength={8} defaultValue={product.hsnCode || ''} className={inputCls} /></Field>
        <Field label="GST rate %"><input name="gstRate" type="number" min="0" max="40" step="0.01" defaultValue={product.gstRate ?? ''} className={inputCls} /></Field>
        <Field label="Manufacturer"><input name="manufacturer" maxLength={255} defaultValue={product.manufacturer || ''} className={inputCls} /></Field>
        <Field label="Barcode"><input name="barcode" maxLength={64} defaultValue={product.barcode || ''} className={inputCls} /></Field>
        <Field label="Warn when stock falls to"><input name="reorderLevel" type="number" min="0" defaultValue={product.reorderLevel} className={inputCls} /></Field>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">{[0, 1, 2].map((i) => <div key={i} className="flex gap-2"><Field label={`Larger pack ${i + 1}`}><input name="packName" maxLength={50} placeholder={['Box', 'Case', ''][i]} defaultValue={packs[i]?.name || ''} className={inputCls} /></Field><Field label="holds"><input name="packUnits" type="number" min="2" defaultValue={packs[i]?.units || ''} className={inputCls} /></Field></div>)}</div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="sampleAllowed" defaultChecked={product.sampleAllowed} /> May be given as a free sample. Never tick this for hypnotics, sedatives or tranquillisers (UCPMP 2024, clause 5.1).</label>
      <p className="text-xs text-[#64748B]">Orders and quotations use the list prices; invoices use the prices of the batch. Ask your accountant for the HSN code and GST rate of each product.</p>
      <div className="flex gap-3"><button className={primaryBtn}>Save</button><button type="button" className={plainBtn} onClick={onCancel}>Close</button></div>
    </form>
  </Card>
);

const History = () => {
  const [filter, setFilter] = useState({ from: daysFromNow(-30), to: isoDay(), q: '' });
  const query = useLater(filter);
  const [movements, , error] = useApi(`/api/stock/movements?${new URLSearchParams(query)}`);
  return (
    <Card title="Stock changes">
      <div className="space-y-5">
        <Notice notice={error && { ok: false, text: error }} />
        <Period value={filter} onChange={setFilter}><Field label="Search"><input className={inputCls} value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} placeholder="Product, batch or reference" /></Field></Period>
        <Table limit={500} empty="No changes in this period." rows={movements} head={['Date', 'Product', 'Batch', 'Warehouse', 'Change', 'Left', 'Reason', 'Details', 'By']} row={(m) => [
          showDate(m.createdAt), m.productName, m.batchNumber, m.warehouse, <span key="c" className={m.changeQty < 0 ? 'text-red-600' : 'text-green-700'}>{m.changeQty > 0 ? `+${m.changeQty}` : m.changeQty}</span>, m.balance,
          MOVEMENTS[m.reason], [m.supplier, m.reference, m.note].filter(Boolean).join(', ') || '-', m.createdBy,
        ]} />
      </div>
    </Card>
  );
};

export default function Stock() {
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState(null);
  const [batches, setBatches] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [packs, setPacks] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [moving, setMoving] = useState(null);
  const [editing, setEditing] = useState(null);
  const [adjusting, setAdjusting] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => Promise.all([apiJson('/api/stock/products'), apiJson('/api/stock/batches'), apiJson('/api/stock/warehouses'), apiJson('/api/stock/packs'), apiJson('/api/org')])
    .then(([p, b, w, k, o]) => { setProducts(p); setBatches(b); setWarehouses(w); setPacks(k); setDivisions(o.divisions); })
    .catch((e) => setNotice({ ok: false, text: e.message })), []);
  useEffect(() => { load(); }, [load]);

  const run = async (endpoint, method, body, text) => {
    try {
      await apiJson(endpoint, { method, body });
      setNotice({ ok: true, text });
      await load();
      return true;
    } catch (e) {
      setNotice({ ok: false, text: e.message });
      return false;
    }
  };

  const receive = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    const body = { ...f, productId: Number(f.productId), quantity: Number(f.quantity), mrp: number(f.mrp), purchasePrice: number(f.purchasePrice), tradePrice: number(f.tradePrice), stockistPrice: number(f.stockistPrice), warehouseId: number(f.warehouseId) };
    if (await run('/api/stock/batches', 'POST', body, `${f.quantity} units of batch ${f.batchNumber.toUpperCase()} received.`)) {
      // Supplier and invoice stay: one delivery usually has many products
      form.reset();
      form.elements.supplier.value = f.supplier;
      form.elements.supplierInvoice.value = f.supplierInvoice;
      form.elements.warehouseId.value = f.warehouseId;
      form.elements.productId.focus();
    }
  };
  const adjust = async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const quantity = Number(f.get('quantity'));
    const change = f.get('reason') === 'COUNT_CORRECTION' ? quantity - adjusting.quantity : -quantity;
    if (change === 0) { setNotice({ ok: false, text: 'That is already the quantity in stock.' }); return; }
    if (await run(`/api/stock/batches/${adjusting.id}/adjust`, 'POST', { change, reason: f.get('reason'), note: f.get('note') }, `Batch ${adjusting.batchNumber} updated.`)) setAdjusting(null);
  };

  const today = isoDay();
  const soon = daysFromNow(90);
  const nameOf = (id) => products?.find((p) => p.id === id)?.name;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist">
        {Object.entries(TABS).map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`px-4 py-2 rounded-full text-sm font-semibold ${tab === key ? 'bg-primary text-white' : 'bg-white border border-[#E2E8F0] text-[#475569]'}`}>{label}</button>
        ))}
      </div>
      <Notice notice={notice} />

      {tab === 'products' && (
        <>
          {editing && <TradeForm products={products} divisions={divisions} packs={packs.filter((k) => k.productId === editing.id)} key={editing.id} product={editing} onCancel={() => setEditing(null)} onSave={async (body) => { if (await run(`/api/stock/products/${editing.id}`, 'PUT', body, `${editing.name} saved.`)) setEditing(null); }} />}
          <Card>
            <Table empty="Add your products first, on the Products page." rows={products} head={['Product', 'For sale', 'HSN', 'GST', 'Manufacturer', '']} row={(p) => [
              <span key="n" className="font-semibold text-[#0F172A]">{p.name} <span className="font-normal text-[#64748B]">{p.packSize}</span></span>,
              <span key="q" className={p.reorderLevel > 0 && p.available <= p.reorderLevel ? 'text-red-600 font-semibold' : ''}>{p.available}{p.reorderLevel > 0 && p.available <= p.reorderLevel && ' (low)'}</span>,
              p.hsnCode || <span key="h" className="text-amber-700">missing</span>, p.gstRate === null ? <span key="g" className="text-amber-700">missing</span> : `${p.gstRate}%`, p.manufacturer || '-',
              <button key="e" onClick={() => { setEditing(p); document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' }); }} className="text-secondary font-semibold">Edit</button>,
            ]} />
          </Card>
        </>
      )}

      {tab === 'batches' && moving && (
        <Card title={`Transfer ${nameOf(moving.productId)}, batch ${moving.batchNumber} (${moving.quantity} in ${warehouses.find((w) => w.id === moving.warehouseId)?.name})`}>
          <form className="grid sm:grid-cols-4 gap-4 items-end" onSubmit={async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); if (await run(`/api/stock/batches/${moving.id}/transfer`, 'POST', { toWarehouseId: Number(f.to), quantity: Number(f.quantity), note: f.note }, `${f.quantity} units transferred.`)) setMoving(null); }}>
            <Field label="To"><select name="to" className={inputCls}>{warehouses.filter((w) => w.id !== moving.warehouseId).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></Field>
            <Field label="Units to transfer"><input name="quantity" type="number" min="1" max={moving.quantity} required className={inputCls} /></Field>
            <Field label="Note"><input name="note" maxLength={500} className={inputCls} /></Field>
            <div className="flex gap-3"><button className={primaryBtn}>Transfer</button><button type="button" className={plainBtn} onClick={() => setMoving(null)}>Close</button></div>
          </form>
        </Card>
      )}

      {tab === 'batches' && (
        <>
          {adjusting && (
            <Card title={`Change stock: ${nameOf(adjusting.productId)}, batch ${adjusting.batchNumber} (${adjusting.quantity} in stock)`}>
              <form onSubmit={adjust} className="grid sm:grid-cols-4 gap-4 items-end">
                <Field label="Reason"><select name="reason" className={inputCls}>{ADJUSTMENTS.map((r) => <option key={r} value={r}>{MOVEMENTS[r]}</option>)}</select></Field>
                <Field label="Units to remove (for a count correction: units you counted)"><input name="quantity" type="number" min="0" required className={inputCls} /></Field>
                <Field label="Note (optional)"><input name="note" maxLength={500} className={inputCls} /></Field>
                <div className="flex gap-3"><button className={primaryBtn}>Save</button><button type="button" className={plainBtn} onClick={() => setAdjusting(null)}>Close</button></div>
              </form>
            </Card>
          )}
          <Card>
            <Table empty="No stock yet. Release a production batch, or use 'Goods bought in'." rows={products && batches} head={['Product', 'Batch', 'Warehouse', 'Expiry', 'In stock', 'MRP', 'PTR / PTS', 'Cost', '']} row={(b) => [
              <span key="n" className="font-semibold text-[#0F172A]">{nameOf(b.productId)}</span>, <span key="b">{b.batchNumber}{b.blockedReason && <span className="text-red-600 font-semibold"> (blocked)</span>}</span>, warehouses.find((w) => w.id === b.warehouseId)?.name,
              <span key="e" className={`whitespace-nowrap ${b.expiryDate < today ? 'text-red-600 font-semibold' : b.expiryDate <= soon ? 'text-amber-700 font-semibold' : ''}`}>{showDate(b.expiryDate)}{b.expiryDate < today ? ' (expired)' : b.expiryDate <= soon ? ' (soon)' : ''}</span>,
              b.quantity, money(b.mrp), [b.tradePrice, b.stockistPrice].map((p) => (p ? money(p) : '-')).join(' / '), money(b.purchasePrice),
              <span key="a" className="whitespace-nowrap"><button onClick={() => { setMoving(null); setAdjusting(b); }} className="text-secondary font-semibold mr-4">Change</button>{warehouses.length > 1 && <button onClick={() => { setAdjusting(null); setMoving(b); document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' }); }} className="text-secondary font-semibold">Transfer</button>}</span>,
            ]} />
          </Card>
        </>
      )}

      {tab === 'receive' && (
        <Card title="Goods bought in (your own production arrives here by itself after release)">
          <form onSubmit={receive} className="space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Field label="Product *"><select name="productId" required defaultValue="" className={inputCls}><option value="" disabled>Choose...</option>{products?.map((p) => <option key={p.id} value={p.id}>{p.name} {p.packSize}</option>)}</select></Field>
              <Field label="Batch number *"><input name="batchNumber" required maxLength={50} className={inputCls} /></Field>
              <Field label="Expiry date * (last day of the printed month)"><input name="expiryDate" type="date" required min={today} className={inputCls} /></Field>
              <Field label="Quantity *"><input name="quantity" type="number" min="1" required className={inputCls} /></Field>
              <Field label="MRP per unit *"><input name="mrp" type="number" min="0.01" step="0.01" required className={inputCls} /></Field>
              <Field label="Purchase price per unit, before GST"><input name="purchasePrice" type="number" min="0" step="0.01" className={inputCls} /></Field>
              <Field label="Retailer price (PTR), before GST"><input name="tradePrice" type="number" min="0.01" step="0.01" className={inputCls} /></Field>
              <Field label="Stockist price (PTS), before GST"><input name="stockistPrice" type="number" min="0.01" step="0.01" className={inputCls} /></Field>
              <Field label="Warehouse"><select name="warehouseId" className={inputCls}>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></Field>
              <Field label="Supplier"><input name="supplier" maxLength={255} className={inputCls} /></Field>
              <Field label="Supplier invoice no."><input name="supplierInvoice" maxLength={100} className={inputCls} /></Field>
            </div>
            <p className="text-xs text-[#64748B]">Count in the unit you sell. If you sell single strips, enter strips and the price of one strip.</p>
            <button className={primaryBtn}>Add to stock</button>
          </form>
        </Card>
      )}

      {tab === 'warehouses' && (
        <Card title="Warehouses and depots">
          <p className="text-sm text-[#64748B] mb-4">Only stock that belongs to your company. What stockists hold is under Stockists, as they report it. Finished production arrives in the first warehouse.</p>
          <form className="grid sm:grid-cols-3 gap-4 items-end mb-6" onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; if (await run('/api/stock/warehouses', 'POST', Object.fromEntries(new FormData(form)), 'Warehouse added.')) form.reset(); }}>
            <Field label="Name *"><input name="name" required maxLength={100} className={inputCls} /></Field><Field label="Address"><input name="address" maxLength={500} className={inputCls} /></Field><div><button className={primaryBtn}>Add warehouse</button></div>
          </form>
          <Table empty="" rows={warehouses} head={['Name', 'Address', 'Units', 'Value at cost', '']} row={(w) => {
            const own = batches.filter((b) => b.warehouseId === w.id);
            return [w.name, w.address || '-', own.reduce((n, b) => n + b.quantity, 0), money(own.reduce((n, b) => n + b.quantity * b.purchasePrice, 0)),
              <button key="r" className="text-secondary font-semibold" onClick={() => { const name = window.prompt('New name', w.name); if (name) run('/api/stock/warehouses', 'POST', { ...w, name }, 'Saved.'); }}>Rename</button>];
          }} />
        </Card>
      )}

      {tab === 'history' && <History />}
    </div>
  );
}
