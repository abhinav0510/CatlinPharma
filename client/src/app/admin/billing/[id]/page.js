"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiJson } from '../../../../utils/api';
import { PAYMENT_MODES, STATES, money, showDate } from '../../../../utils/billing';
import { useSettings } from '../../../../hooks/useSettings';
import { Card, Field, Notice, inputCls, plainBtn, primaryBtn } from '../../../../components/admin/ui';

const Row = ({ label, value, strong }) => (
  <div className={`flex justify-between gap-8 py-1 ${strong ? 'font-bold text-base border-t border-slate-300 mt-1 pt-2' : ''}`}><span>{label}</span><span>{value}</span></div>
);
const ModeSelect = () => <select name="mode" className={inputCls}>{Object.entries(PAYMENT_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>;

/** The part that is printed. */
const Sheet = ({ data, terms }) => {
  const { invoice: i, items, creditNotes } = data;
  const gst = i.title === 'Tax invoice';
  return (
    <article className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-sm text-[#0F172A] print:border-0 print:p-0 print:text-[11px]">
      <header className="flex flex-wrap justify-between gap-6 border-b border-slate-300 pb-4">
        <div>
          <h1 className="text-xl font-bold print:text-base">{i.sellerName}</h1>
          <p className="whitespace-pre-line text-slate-600">{i.sellerAddress}</p>
          <p className="text-slate-600">{i.sellerPhone}</p>
          {i.sellerGstin && <p>GSTIN: {i.sellerGstin}</p>}
          {i.sellerDrugLicense && <p>Drug licence: {i.sellerDrugLicense}</p>}
        </div>
        <div className="text-right">
          <h2 className="text-lg font-bold uppercase print:text-sm">{i.title}</h2>
          <p className="font-semibold">{i.number}</p>
          <p>{showDate(i.createdAt)}</p>
          {i.status === 'CANCELLED' && <p className="text-red-600 font-bold uppercase">Cancelled</p>}
        </div>
      </header>
      <section className="grid sm:grid-cols-2 print:grid-cols-2 gap-4 py-4">
        <div>
          <p className="text-slate-500">Bill to</p>
          <p className="font-semibold">{i.customerName}</p>
          <p className="whitespace-pre-line">{i.customerAddress}</p>
          <p>{i.customerPhone}</p>
          {i.customerGstin && <p>GSTIN: {i.customerGstin}</p>}
          {i.customerDrugLicense && <p>Drug licence: {i.customerDrugLicense}</p>}
        </div>
        <div className="sm:text-right print:text-right">
          {gst && i.placeOfSupply && <p>Place of supply: {STATES[i.placeOfSupply]} ({i.placeOfSupply})</p>}
          {i.patientName && <p>Patient: {i.patientName}</p>}
          {i.prescriber && <p>Doctor: {i.prescriber}</p>}
        </div>
      </section>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead><tr className="border-y border-slate-300 text-slate-600">
            <th className="py-2 pr-2">Product</th>{gst && <th className="pr-2">HSN</th>}<th className="pr-2">Batch</th><th className="pr-2">Expiry</th><th className="pr-2 text-right">Qty</th><th className="pr-2 text-right">MRP</th>
            <th className="pr-2 text-right">Rate</th><th className="pr-2 text-right">Disc. %</th>{gst && <><th className="pr-2 text-right">Taxable</th><th className="pr-2 text-right">GST %</th></>}<th className="text-right">Amount</th>
          </tr></thead>
          <tbody>
            {items.map((l) => (
              <tr key={l.id} className="border-b border-slate-200">
                <td className="py-2 pr-2">{l.productName}{l.returnedQuantity > 0 && <span className="text-red-600"> ({l.returnedQuantity} returned)</span>}</td>{gst && <td className="pr-2">{l.hsnCode}</td>}
                <td className="pr-2">{l.batchNumber}</td><td className="pr-2 whitespace-nowrap">{showDate(l.expiryDate)}</td><td className="pr-2 text-right">{l.quantity}</td><td className="pr-2 text-right">{l.mrp.toFixed(2)}</td>
                <td className="pr-2 text-right">{l.rate.toFixed(2)}</td><td className="pr-2 text-right">{l.discountPercent === 100 ? 'Free' : l.discountPercent || ''}</td>{gst && <><td className="pr-2 text-right">{l.taxable.toFixed(2)}</td><td className="pr-2 text-right">{l.gstRate}</td></>}
                <td className="text-right">{(l.taxable + l.cgst + l.sgst + l.igst).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap print:flex-nowrap justify-between gap-8 pt-4">
        <div className="max-w-sm space-y-2">
          {i.notes && <p>{i.notes}</p>}
          {terms && <p className="whitespace-pre-line text-slate-600">{terms}</p>}
          {i.title === 'Bill of supply' && <p>Composition taxable person, not eligible to collect tax on supplies.</p>}
        </div>
        <div className="w-64 ml-auto">
          {gst && <Row label="Taxable value" value={money(i.taxable)} />}
          {i.cgst > 0 && <><Row label="CGST" value={money(i.cgst)} /><Row label="SGST / UTGST" value={money(i.sgst)} /></>}
          {i.igst > 0 && <Row label="IGST" value={money(i.igst)} />}
          {i.roundOff !== 0 && <Row label="Round off" value={money(i.roundOff)} />}
          <Row label="Total" value={money(i.total)} strong />
          {creditNotes.map((c) => <Row key={c.id} label={`Return ${c.number}`} value={money(-c.total)} />)}
          <Row label="Paid" value={money(i.paid)} />
          {i.status === 'ISSUED' && i.total - i.returned - i.paid !== 0 && <Row label={i.total - i.returned - i.paid > 0 ? 'Balance due' : 'To refund'} value={money(Math.abs(i.total - i.returned - i.paid))} />}
        </div>
      </div>
      <p className="text-right pt-12">For {i.sellerName}<br /><br />Authorised signatory</p>
    </article>
  );
};

export default function InvoicePage() {
  const { id } = useParams();
  const { settings } = useSettings();
  const [data, setData] = useState(null);
  const [role, setRole] = useState('');
  const [panel, setPanel] = useState('');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([apiJson(`/api/invoices/${id}`), apiJson('/api/account')])
      .then(([invoice, account]) => { setData(invoice); setRole(account.role); })
      .catch((e) => setNotice({ ok: false, text: e.message }));
  }, [id]);

  if (!data) return notice ? <Notice notice={notice} /> : <p className="text-sm text-[#64748B]">Loading...</p>;
  const { invoice, items, payments, creditNotes } = data;
  const balance = Math.round((invoice.total - invoice.returned - invoice.paid) * 100) / 100;
  const issued = invoice.status === 'ISSUED';

  const send = (action, body, text) => async (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    try {
      setData(await apiJson(`/api/invoices/${id}/${action}`, { method: 'POST', body: body(form) }));
      setNotice({ ok: true, text });
      setPanel('');
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    }
    setBusy(false);
  };
  const toggle = (name) => () => setPanel(panel === name ? '' : name);

  return (
    <div className="space-y-6 max-w-5xl print:max-w-none">
      <div className="print:hidden space-y-6">
        <Notice notice={notice} />
        <div className="flex flex-wrap gap-3">
          <button className={primaryBtn} onClick={() => window.print()}>Print or save as PDF</button>
          {issued && balance !== 0 && <button className={plainBtn} onClick={toggle('pay')}>{balance > 0 ? 'Record a payment' : 'Record the refund'}</button>}
          {issued && items.some((l) => l.returnedQuantity < l.quantity) && <button className={plainBtn} onClick={toggle('return')}>Return items</button>}
          {issued && invoice.returned === 0 && ['ROLE_ADMIN', 'ROLE_SUPER_ADMIN'].includes(role) && <button className={`${plainBtn} text-red-600`} onClick={toggle('cancel')}>Cancel invoice</button>}
        </div>
        {invoice.cancelReason && <p className="text-sm text-[#64748B]">Cancelled: {invoice.cancelReason}</p>}

        {panel === 'pay' && (
          <Card title={balance > 0 ? 'Payment received' : 'Money given back'}>
            <form className="grid sm:grid-cols-4 gap-4 items-end" onSubmit={send('payments', (f) => ({ amount: Number(f.get('amount')) * Math.sign(balance), mode: f.get('mode'), reference: f.get('reference') }), 'Saved.')}>
              <Field label="Amount"><input name="amount" type="number" step="0.01" min="0.01" max={Math.abs(balance)} defaultValue={Math.abs(balance)} required className={inputCls} /></Field>
              <Field label="By"><ModeSelect /></Field>
              <Field label="Reference (optional)"><input name="reference" maxLength={100} className={inputCls} /></Field>
              <button className={primaryBtn} disabled={busy}>Save</button>
            </form>
          </Card>
        )}
        {panel === 'return' && (
          <Card title="Returned items">
            <form className="space-y-4" onSubmit={send('returns', (f) => ({ reason: f.get('reason'), restock: f.get('restock') === 'on', items: items.map((l) => ({ itemId: l.id, quantity: Number(f.get(`q${l.id}`)) || 0 })) }), 'Return saved as a credit note.')}>
              {items.filter((l) => l.returnedQuantity < l.quantity).map((l) => (
                <label key={l.id} className="flex items-center justify-between gap-4 text-sm"><span>{l.productName}, batch {l.batchNumber} ({l.quantity - l.returnedQuantity} can be returned)</span>
                  <input name={`q${l.id}`} type="number" min="0" max={l.quantity - l.returnedQuantity} defaultValue="0" className={`${inputCls} !w-28`} /></label>
              ))}
              <Field label="Reason *"><input name="reason" required maxLength={500} className={inputCls} /></Field>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="restock" /> The packs are unopened and fit for sale: put them back in stock</label>
              <button className={primaryBtn} disabled={busy}>Save the return</button>
            </form>
          </Card>
        )}
        {panel === 'cancel' && (
          <Card title="Cancel this invoice">
            <form className="grid sm:grid-cols-3 gap-4 items-end" onSubmit={send('cancel', (f) => ({ reason: f.get('reason'), refundMode: f.get('mode') }), 'Invoice cancelled and stock put back.')}>
              <Field label="Reason *"><input name="reason" required maxLength={500} className={inputCls} /></Field>
              {invoice.paid > 0 && <Field label={`Refund ${money(invoice.paid)} by`}><ModeSelect /></Field>}
              <button className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-xl text-sm" disabled={busy}>Cancel the invoice</button>
            </form>
          </Card>
        )}
      </div>

      <Sheet data={data} terms={settings.invoice_terms} />

      {(payments.length > 0 || creditNotes.length > 0) && (
        <div className="print:hidden">
          <Card title="History">
            <ul className="text-sm divide-y divide-[#E2E8F0]">
              {payments.map((p) => <li key={p.id} className="py-2">{showDate(p.createdAt)}: {p.amount > 0 ? 'received' : 'refunded'} {money(Math.abs(p.amount))} by {PAYMENT_MODES[p.mode]}{p.reference && `, ${p.reference}`} ({p.createdBy})</li>)}
              {creditNotes.map((c) => <li key={`c${c.id}`} className="py-2">{showDate(c.createdAt)}: credit note {c.number} for {money(c.total)}, {c.reason} ({c.restocked ? 'back in stock' : 'not put back in stock'})</li>)}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
