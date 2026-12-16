"use client";

import { useState } from 'react';
import { daysFromNow, showDate } from '../../../utils/billing';
import { Card, Field, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const OUTCOMES = { MET: 'Met in person', ORDER_TAKEN: 'Order taken', NOT_AVAILABLE: 'Not available', CLOSED: 'Closed' };
const RESPONSES = { POSITIVE: 'Interested', NEUTRAL: 'Neutral', NEGATIVE: 'Not interested' };

/** What happened at a visit. It stays on the screen from check-in to check-out. */
export default function VisitForm({ place, visit, data, onDone, onAbandon }) {
  const [products, setProducts] = useState([]);
  const [samples, setSamples] = useState({});
  const [busy, setBusy] = useState(false);
  const isDoctor = place.kind === 'doctor';
  const setProduct = (i, change) => setProducts(products.map((p, n) => (n === i ? { ...p, ...change } : p)));

  const save = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    await onDone({
      outcome: f.outcome, notes: f.notes, jointWithId: f.jointWithId ? Number(f.jointWithId) : null, followUpOn: f.followUpOn || null, followUpNote: f.followUpNote,
      products: products.filter((p) => p.productId).map((p) => ({ productId: Number(p.productId), materialId: p.materialId ? Number(p.materialId) : null, response: p.response || null })),
      samples: Object.entries(samples).filter(([, q]) => Number(q) > 0).map(([requestId, quantity]) => ({ requestId: Number(requestId), quantity: Number(quantity) })),
    });
  };

  return (
    <Card title={`Visit: ${place.name}`}>
      <form onSubmit={save} className="space-y-5">
        <p className="text-sm text-[#475569]">{place.detail}. Checked in at {new Date(visit.checkIn.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}{visit.checkIn.lat === undefined && <span className="text-amber-700"> without a location. Allow location access for this site.</span>}</p>
        <Field label="Result *"><select name="outcome" required className={inputCls} defaultValue=""><option value="" disabled>Choose...</option>{Object.entries(OUTCOMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>

        <fieldset className="space-y-3">
          <legend className="text-xs font-semibold text-[#475569]">Products discussed</legend>
          {products.map((p, i) => {
            const materials = data.materials.filter((m) => String(m.productId) === p.productId);
            return (
              <div key={p.key} className="grid sm:grid-cols-3 gap-2 border-l-2 border-[#E2E8F0] pl-3">
                <select aria-label={`Product ${i + 1}`} className={inputCls} value={p.productId} onChange={(e) => setProduct(i, { productId: e.target.value, materialId: '' })}><option value="">Product...</option>{data.products.filter((x) => String(x.id) === p.productId || !products.some((y) => y.productId === String(x.id))).map((x) => <option key={x.id} value={x.id}>{x.name} {x.strength}</option>)}</select>
                <select aria-label={`Material ${i + 1}`} className={inputCls} value={p.materialId} onChange={(e) => setProduct(i, { materialId: e.target.value })} disabled={!materials.length}><option value="">{materials.length ? 'Material shown...' : 'No approved material'}</option>{materials.map((m) => <option key={m.id} value={m.id}>{m.title} v{m.version}</option>)}</select>
                <select aria-label={`Response ${i + 1}`} className={inputCls} value={p.response} onChange={(e) => setProduct(i, { response: e.target.value })}><option value="">Response...</option>{Object.entries(RESPONSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </div>
            );
          })}
          <button type="button" className={plainBtn} onClick={() => setProducts([...products, { key: crypto.randomUUID(), productId: '', materialId: '', response: '' }])}>Add a product</button>
        </fieldset>

        {isDoctor && data.samples.length > 0 && (
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-[#475569]">Free samples given</legend>
            {!place.samplesOk ? <p className="text-sm text-amber-700">Samples need the registration number and address of this doctor. Add them on the Doctors page.</p> : data.samples.map((s) => (
              <label key={s.id} className="flex items-center justify-between gap-3 text-sm"><span>{s.product}, batch {s.batchNumber}, expires {showDate(s.expiryDate)} ({s.remaining} left)</span>
                <input type="number" min="0" max={Math.min(12, s.remaining)} aria-label={`Samples of ${s.product}`} className={`${inputCls} !w-24`} value={samples[s.id] || ''} onChange={(e) => setSamples({ ...samples, [s.id]: e.target.value })} /></label>
            ))}
            <p className="text-xs text-[#64748B]">At most 12 packs of a product per doctor and year (UCPMP 2024).</p>
          </fieldset>
        )}

        <Field label="Notes (no patient names)"><textarea name="notes" rows={3} maxLength={2000} className={inputCls} /></Field>
        <div className="grid sm:grid-cols-3 gap-3">
          <Field label="Follow up on"><input type="date" name="followUpOn" min={daysFromNow(0)} className={inputCls} /></Field>
          <div className="sm:col-span-2"><Field label="What to do then"><input name="followUpNote" maxLength={500} className={inputCls} /></Field></div>
          {data.colleagues.length > 0 && <Field label="Joint visit with"><select name="jointWithId" className={inputCls}><option value="">-</option>{data.colleagues.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>}
        </div>
        <div className="flex flex-wrap items-center gap-4"><button className={`${primaryBtn} !py-3.5 grow sm:grow-0`} disabled={busy}>{busy ? 'Finding your location...' : 'Check out and save'}</button><button type="button" className="text-red-600 text-sm font-semibold" onClick={onAbandon}>Discard</button></div>
      </form>
    </Card>
  );
}
