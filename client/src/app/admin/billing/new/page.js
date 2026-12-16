"use client";

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiJson } from '../../../../utils/api';
import { PAYMENT_MODES, STOCKISTS, isoDay, money, previewTotal, showDate } from '../../../../utils/billing';
import { PRESCRIPTION_TYPES } from '../../../../utils/content';
import { Card, Field, Notice, inputCls, primaryBtn } from '../../../../components/admin/ui';

const WALK_IN = { customerId: '', customerName: '', customerPhone: '', patientName: '', prescriber: '', notes: '' };

export default function NewInvoice() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [form, setForm] = useState(WALK_IN);
  const [pricesIncludeTax, setPricesIncludeTax] = useState(true);
  const [lines, setLines] = useState([]);
  const [search, setSearch] = useState('');
  const [payment, setPayment] = useState({ kind: 'FULL', mode: 'CASH', amount: '', reference: '' });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    Promise.all([apiJson('/api/stock/products'), apiJson('/api/stock/batches'), apiJson('/api/customers'), apiJson('/api/settings')])
      .then(([products, batches, customers, settings]) => setData({
        products,
        batches: batches.filter((b) => b.expiryDate >= isoDay() && !b.blockedReason), // already sorted: first to expire comes first
        customers: customers.filter((c) => c.isActive && c.status === 'APPROVED'),
        chargesGst: Boolean(settings.company_gstin) && settings.gst_scheme !== 'COMPOSITION',
      }))
      .catch((e) => setNotice({ ok: false, text: e.message }));
  }, []);

  const found = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q && data ? data.products.filter((p) => p.name.toLowerCase().includes(q) || p.barcode?.toLowerCase() === q).slice(0, 8) : [];
  }, [search, data]);

  if (!data) return notice ? <Notice notice={notice} /> : <p className="text-sm text-[#64748B]">Loading...</p>;

  const customer = data.customers.find((c) => String(c.id) === form.customerId);
  const trade = customer && customer.type !== 'PATIENT';
  // Stockists get their own price (PTS), everyone else in the trade the retailer price (PTR)
  const priceOf = (batch, withTax, buyer = customer) => (withTax ? batch.mrp : (STOCKISTS.includes(buyer?.type) && batch.stockistPrice) || batch.tradePrice || '');
  const batchesOf = (productId) => data.batches.filter((b) => b.productId === productId);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const setLine = (key, change) => setLines(lines.map((l) => (l.key === key ? { ...l, ...change } : l)));

  const changePricing = (withTax, buyer = customer) => {
    setPricesIncludeTax(withTax);
    setLines(lines.map((l) => ({ ...l, rate: priceOf(data.batches.find((b) => b.id === l.batchId), withTax, buyer) })));
  };
  const chooseCustomer = (e) => {
    const next = data.customers.find((c) => String(c.id) === e.target.value);
    setForm({ ...form, customerId: e.target.value });
    if (!next && payment.kind !== 'FULL') setPayment({ ...payment, kind: 'FULL' });
    const withTax = !next || next.type === 'PATIENT';
    changePricing(withTax, next);
  };
  const add = (product) => {
    const used = lines.filter((l) => l.productId === product.id).map((l) => l.batchId);
    const batch = batchesOf(product.id).find((b) => !used.includes(b.id));
    if (!batch) {
      setNotice({ ok: false, text: used.length ? `Every batch of ${product.name} is already on this invoice.` : `${product.name} is out of stock.` });
      return;
    }
    setNotice(null);
    setLines([...lines, { key: crypto.randomUUID(), productId: product.id, name: product.name, prescriptionType: product.prescriptionType, gstRate: product.gstRate, batchId: batch.id, quantity: 1, free: '', rate: priceOf(batch, pricesIncludeTax), discountPercent: '' }]);
    setSearch('');
  };

  const needsPrescription = !trade && lines.some((l) => l.prescriptionType && l.prescriptionType !== 'OTC');
  const total = previewTotal(lines, pricesIncludeTax, data.chargesGst);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const { id } = await apiJson('/api/invoices', {
        method: 'POST',
        body: {
          ...form,
          customerId: form.customerId ? Number(form.customerId) : null,
          pricesIncludeTax,
          items: lines.flatMap((l) => {
            const line = { batchId: l.batchId, quantity: Number(l.quantity), rate: l.rate === '' ? null : Number(l.rate), discountPercent: Number(l.discountPercent) || 0 };
            // Free packs (10+1) are a line of their own with 100% discount, so stock, returns and recalls include them
            return Number(l.free) > 0 ? [line, { ...line, quantity: Number(l.free), discountPercent: 100 }] : [line];
          }),
          // no amount = paid in full: the server knows the exact total
          payment: payment.kind === 'NONE' ? null : { mode: payment.mode, reference: payment.reference, amount: payment.kind === 'PART' ? Number(payment.amount) : null },
        },
      });
      router.push(`/admin/billing/${id}`);
    } catch (err) {
      setNotice({ ok: false, text: err.message });
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <Card title="Customer">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="Customer">
            <select className={inputCls} value={form.customerId} onChange={chooseCustomer}>
              <option value="">Walk-in customer</option>
              {data.customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.phone ? ` (${c.phone})` : ''}</option>)}
            </select>
          </Field>
          {!customer && <Field label="Name (optional)"><input className={inputCls} value={form.customerName} onChange={set('customerName')} /></Field>}
          {!customer && <Field label="Phone (optional)"><input className={inputCls} maxLength={30} value={form.customerPhone} onChange={set('customerPhone')} /></Field>}
          <Field label="Prices">
            <select className={inputCls} value={pricesIncludeTax ? 'MRP' : 'TRADE'} onChange={(e) => changePricing(e.target.value === 'MRP')}>
              <option value="MRP">Retail: MRP, GST included</option><option value="TRADE">Trade: trade price, GST added</option>
            </select>
          </Field>
        </div>
        {customer && <p className="text-sm text-[#64748B] mt-3">Already due: {money(customer.outstanding)}{customer.creditLimit > 0 && ` of a ${money(customer.creditLimit)} limit`}. <Link href="/admin/customers" className="text-secondary font-semibold">Customers</Link></p>}
      </Card>

      <Card title="Products">
        <div className="relative max-w-xl">
          <input className={inputCls} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Type a product name or scan its barcode" aria-label="Add a product"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (found[0]) add(found[0]); } }} />
          {found.length > 0 && (
            <ul className="absolute z-10 inset-x-0 mt-1 bg-white border border-[#CBD5E1] rounded-xl shadow-lg overflow-hidden">
              {found.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => add(p)} className="w-full text-left px-4 py-2.5 text-sm hover:bg-brand-50 flex justify-between gap-4">
                    <span>{p.name} <span className="text-[#64748B]">{p.packSize}</span></span><span className={p.available ? 'text-[#64748B]' : 'text-red-600'}>{p.available} in stock</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {lines.length > 0 && (
          <div className="overflow-x-auto mt-5">
            <table className="w-full text-sm text-left min-w-[840px]">
              <thead className="text-xs text-[#64748B]"><tr><th className="py-2 pr-3">Product</th><th className="pr-3">Batch</th><th className="pr-3 w-24">Quantity</th><th className="pr-3 w-20">Free</th><th className="pr-3 w-32">{pricesIncludeTax ? 'Price with GST' : 'Price before GST'}</th><th className="pr-3 w-24">Discount %</th><th /></tr></thead>
              <tbody>
                {lines.map((l) => {
                  const batch = data.batches.find((b) => b.id === l.batchId);
                  return (
                    <tr key={l.key} className="border-t border-[#E2E8F0]">
                      <td className="py-3 pr-3"><p className="font-semibold text-[#0F172A]">{l.name}</p>{l.prescriptionType && <p className="text-xs text-[#64748B]">{PRESCRIPTION_TYPES[l.prescriptionType]}</p>}</td>
                      <td className="pr-3">
                        <select aria-label={`Batch of ${l.name}`} className={inputCls} value={l.batchId} onChange={(e) => { const b = data.batches.find((x) => x.id === Number(e.target.value)); setLine(l.key, { batchId: b.id, rate: priceOf(b, pricesIncludeTax) }); }}>
                          {batchesOf(l.productId).filter((b) => b.id === l.batchId || !lines.some((o) => o.batchId === b.id)).map((b) => <option key={b.id} value={b.id}>{b.batchNumber}, exp. {showDate(b.expiryDate)}, {b.quantity} left</option>)}
                        </select>
                      </td>
                      <td className="pr-3"><input aria-label={`Quantity of ${l.name}`} type="number" required min="1" max={batch.quantity} className={inputCls} value={l.quantity} onChange={(e) => setLine(l.key, { quantity: e.target.value })} /></td>
                      <td className="pr-3"><input aria-label={`Free packs of ${l.name}`} type="number" min="0" max={batch.quantity - (Number(l.quantity) || 0)} className={inputCls} value={l.free} onChange={(e) => setLine(l.key, { free: e.target.value })} /></td>
                      <td className="pr-3"><input aria-label={`Price of ${l.name}`} type="number" required min="0.01" step="0.01" max={batch.mrp} className={inputCls} value={l.rate} onChange={(e) => setLine(l.key, { rate: e.target.value })} /></td>
                      <td className="pr-3"><input aria-label={`Discount on ${l.name}`} type="number" min="0" max="100" step="0.01" className={inputCls} value={l.discountPercent} onChange={(e) => setLine(l.key, { discountPercent: e.target.value })} /></td>
                      <td><button type="button" aria-label={`Remove ${l.name}`} onClick={() => setLines(lines.filter((o) => o.key !== l.key))} className="p-2 text-red-600"><span className="material-symbols-outlined block text-lg">delete</span></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {needsPrescription && (
          <div className="grid sm:grid-cols-2 gap-4 mt-5 p-4 rounded-xl bg-amber-50 border border-amber-200">
            <p className="sm:col-span-2 text-sm text-amber-800">This invoice contains a prescription medicine. Check the prescription and enter its details.</p>
            <Field label={customer ? 'Patient (if not the customer)' : 'Patient *'}><input className={inputCls} required={!customer} value={form.patientName} onChange={set('patientName')} /></Field>
            <Field label="Doctor: name, address, registration no. *"><input className={inputCls} required maxLength={500} value={form.prescriber} onChange={set('prescriber')} /></Field>
          </div>
        )}
      </Card>

      <Card title="Payment">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Paid">
            <select className={inputCls} value={payment.kind} onChange={(e) => setPayment({ ...payment, kind: e.target.value })}>
              <option value="FULL">In full</option>{customer && <><option value="PART">In part</option><option value="NONE">Later (credit)</option></>}
            </select>
          </Field>
          {payment.kind === 'PART' && <Field label="Amount received"><input type="number" required min="0.01" step="0.01" className={inputCls} value={payment.amount} onChange={(e) => setPayment({ ...payment, amount: e.target.value })} /></Field>}
          {payment.kind !== 'NONE' && <Field label="Paid by"><select className={inputCls} value={payment.mode} onChange={(e) => setPayment({ ...payment, mode: e.target.value })}>{Object.entries(PAYMENT_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>}
          {payment.kind !== 'NONE' && payment.mode !== 'CASH' && <Field label="Reference (optional)"><input className={inputCls} maxLength={100} value={payment.reference} onChange={(e) => setPayment({ ...payment, reference: e.target.value })} /></Field>}
          <Field label="Note on the invoice (optional)"><input className={inputCls} maxLength={500} value={form.notes} onChange={set('notes')} /></Field>
        </div>
        <div className="mt-6 space-y-4">
          <Notice notice={notice} />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-2xl font-bold text-[#0F172A]">Total {money(total)}</p>
            <button className={primaryBtn} disabled={saving || lines.length === 0}>{saving ? 'Saving...' : 'Issue invoice'}</button>
          </div>
          <p className="text-xs text-[#64748B]">An issued invoice cannot be edited. It can be cancelled by an administrator, or items can be returned.</p>
        </div>
      </Card>
    </form>
  );
}
