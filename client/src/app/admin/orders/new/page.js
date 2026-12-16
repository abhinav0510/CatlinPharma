"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiJson } from '../../../../utils/api';
import { CUSTOMER_TYPES, STOCKISTS, daysFromNow, isoDay, money } from '../../../../utils/billing';
import { Picker, useApi } from '../../../../components/admin/kit';
import { Card, Field, Notice, inputCls, plainBtn, primaryBtn } from '../../../../components/admin/ui';

export default function NewOrder() {
  const router = useRouter();
  const [customers] = useApi('/api/customers');
  const [products] = useApi('/api/catalogue');
  const [form, setForm] = useState({ kind: 'ORDER', customerId: '', supplierId: '', leadId: '', validUntil: daysFromNow(30), notes: '' });
  const [lines, setLines] = useState([]);
  const [preview, setPreview] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { Promise.resolve().then(() => { const q = new URLSearchParams(window.location.search); setForm((f) => ({ ...f, customerId: q.get('customer') || '', leadId: q.get('lead') || '' })); }); }, []);

  const items = JSON.stringify(lines.map((l) => ({ productId: l.id, quantity: Number(l.quantity) * Number(l.units), discountPercent: Number(l.discount) || 0 })));
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      if (!form.customerId || items === '[]') { setPreview(null); return; }
      apiJson('/api/orders/preview', { method: 'POST', body: { customerId: Number(form.customerId), items: JSON.parse(items) } })
        .then((p) => current && (setPreview(p), setNotice(null))).catch((e) => current && (setPreview(null), setNotice({ ok: false, text: e.message })));
    }, 300);
    return () => { current = false; clearTimeout(timer); };
  }, [form.customerId, items]);

  const trade = customers?.filter((c) => c.isActive && c.type !== 'PATIENT');
  const customer = trade?.find((c) => String(c.id) === form.customerId);
  const quote = form.kind === 'QUOTE';
  const maySecondary = customer && !STOCKISTS.includes(customer.type) && !quote;
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const setLine = (id, change) => setLines(lines.map((l) => (l.id === id ? { ...l, ...change } : l)));
  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { id } = await apiJson('/api/orders', { method: 'POST', body: { kind: form.kind, customerId: Number(form.customerId), supplierId: maySecondary && form.supplierId ? Number(form.supplierId) : null, leadId: form.leadId ? Number(form.leadId) : null, validUntil: quote ? form.validUntil : null, notes: form.notes, items: JSON.parse(items) } });
      router.push(`/admin/orders/${id}`);
    } catch (err) {
      setNotice({ ok: false, text: err.message });
      setSaving(false);
    }
  };
  return (
    <form onSubmit={save} className="space-y-6">
      <Notice notice={notice} />
      <Card title="Customer">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Kind"><select className={inputCls} value={form.kind} onChange={set('kind')}><option value="ORDER">Order</option><option value="QUOTE">Quotation</option></select></Field>
          <Field label="Customer *"><select required className={inputCls} value={form.customerId} onChange={set('customerId')}><option value="">Choose...</option>{trade?.map((c) => <option key={c.id} value={c.id}>{c.name} ({CUSTOMER_TYPES[c.type]}{c.status !== 'APPROVED' ? ', not approved yet' : ''})</option>)}</select></Field>
          {maySecondary && <Field label="Delivered by"><select className={inputCls} value={form.supplierId} onChange={set('supplierId')}><option value="">Our company (primary sale)</option>{trade.filter((c) => STOCKISTS.includes(c.type)).map((c) => <option key={c.id} value={c.id}>{c.name} (secondary order)</option>)}</select></Field>}
          {quote && <Field label="Valid until *"><input type="date" required min={isoDay()} className={inputCls} value={form.validUntil} onChange={set('validUntil')} /></Field>}
          <Field label="Note"><input maxLength={500} className={inputCls} value={form.notes} onChange={set('notes')} /></Field>
        </div>
      </Card>
      <Card title="Products">
        <div className="max-w-md mb-4"><Picker label="Add a product" placeholder="Add a product: name, generic, strength or SKU" items={products?.filter((p) => !lines.some((l) => l.id === p.id))} detail={(p) => [p.strength, p.packSize, p.genericName, p.sku].filter(Boolean).join(', ')} onPick={(p) => setLines([...lines, { id: p.id, name: p.name, packs: p.packs, available: p.available, quantity: 1, units: 1, discount: '' }])} /></div>
        <div className="space-y-3">
          {lines.map((l) => (
            <div key={l.id} className="grid sm:grid-cols-[2fr_1fr_1fr_1fr_auto] gap-3 items-end border-b border-[#E2E8F0] pb-3">
              <p className="text-sm self-center"><strong>{l.name}</strong><span className="block text-xs text-[#64748B]">{Number(l.available)} in stock</span></p>
              <Field label="Quantity"><input type="number" min="1" required aria-label={`Quantity of ${l.name}`} className={inputCls} value={l.quantity} onChange={(e) => setLine(l.id, { quantity: e.target.value })} /></Field>
              <Field label="Unit"><select aria-label={`Unit of ${l.name}`} className={inputCls} value={l.units} onChange={(e) => setLine(l.id, { units: e.target.value })}><option value={1}>Single pack</option>{l.packs.map((k) => <option key={k.id} value={k.units}>{k.name} of {k.units}</option>)}</select></Field>
              <Field label="Extra discount %"><input type="number" min="0" max="99" step="0.01" aria-label={`Discount on ${l.name}`} className={inputCls} value={l.discount} onChange={(e) => setLine(l.id, { discount: e.target.value })} /></Field>
              <button type="button" className="text-red-600 font-semibold text-sm pb-2.5" onClick={() => setLines(lines.filter((x) => x.id !== l.id))}>Remove</button>
            </div>
          ))}
        </div>
      </Card>
      {preview && (
        <Card title="Result with price list and schemes">
          <ul className="text-sm divide-y divide-[#E2E8F0]">{preview.lines.map((l, i) => <li key={i} className="py-2 flex flex-wrap justify-between gap-2"><span>{l.quantity} × {l.name} at {money(l.rate)}{Number(l.percent) === 100 ? <strong className="text-green-700"> free</strong> : Number(l.percent) > 0 && ` less ${Number(l.percent)}%`}{l.scheme && <span className="text-[#64748B]"> ({l.scheme})</span>}</span><strong>{money(l.taxable)}</strong></li>)}</ul>
          <p className="mt-3 text-sm">Before tax <strong>{money(preview.taxable)}</strong>, GST about {money(preview.gst)}, together <strong>{money(Number(preview.taxable) + Number(preview.gst))}</strong></p>
          {!quote && preview.needsApproval && <p className="text-sm text-amber-700 mt-2">This order waits for approval before it is delivered.</p>}
        </Card>
      )}
      <div className="flex gap-3"><button className={primaryBtn} disabled={saving || !preview}>{quote ? 'Save quotation' : 'Place order'}</button><button type="button" className={plainBtn} onClick={() => router.push('/admin/orders')}>Cancel</button></div>
    </form>
  );
}
