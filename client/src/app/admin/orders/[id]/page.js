"use client";

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { apiJson } from '../../../../utils/api';
import { money, showDate } from '../../../../utils/billing';
import { hasRole } from '../../../../components/admin/roles';
import { Badge, useAction, useApi } from '../../../../components/admin/kit';
import { useSettings } from '../../../../hooks/useSettings';
import { Card, Notice, plainBtn, primaryBtn } from '../../../../components/admin/ui';

export default function Order() {
  const { id } = useParams();
  const router = useRouter();
  const { settings, brand } = useSettings();
  const [data, reload, error] = useApi(`/api/orders/${id}`);
  const [me] = useApi('/api/account');
  const { notice, run } = useAction(reload);
  if (!data) return error ? <Notice notice={{ ok: false, text: error }} /> : <p className="text-sm text-[#64748B]">Loading...</p>;
  const { order: o, items, invoices } = data;
  const quote = o.kind === 'QUOTE', primary = !quote && !o.supplierId, office = hasRole(me, 'SAB');
  const open = items.some((i) => Number(i.delivered) < i.quantity);
  const post = (action, text, body = {}) => run(() => apiJson(`/api/orders/${id}/${action}`, { method: 'POST', body }), text);
  const convert = async () => { const r = await post('convert'); if (r) { router.push(`/admin/orders/${r.id}`); } };
  const running = ['OPEN', 'PENDING', 'APPROVED'].includes(o.status) && (!primary || open);
  return (
    <div className="space-y-6">
      <div className="print:hidden space-y-4">
        <Link href="/admin/orders" className="text-sm text-secondary font-semibold">All orders</Link>
        <Notice notice={notice} />
        <div className="flex flex-wrap items-center gap-3">
          <Badge value={o.status} />{o.decisionNote && <span className="text-sm">{o.decisionNote}</span>}
          {primary && o.status === 'APPROVED' && open && office && <button className={primaryBtn} onClick={() => post('fulfil', (r) => (r.complete ? 'Delivered completely. The invoice is ready.' : 'Delivered what is in stock. The rest stays open.'))}>Deliver and invoice</button>}
          {!quote && !primary && o.status === 'APPROVED' && <button className={primaryBtn} onClick={() => post('supplied', 'Marked as supplied.')}>The stockist has supplied it</button>}
          {quote && o.status === 'OPEN' && <button className={primaryBtn} onClick={convert}>Turn into an order</button>}
          <button className={plainBtn} onClick={() => window.print()}>Print or save as PDF</button>
          {running && (!invoices.length || office) && <button className={`${plainBtn} text-red-600`} onClick={() => window.confirm(invoices.length ? 'Close this order? What is still open will not be delivered.' : 'Cancel it?') && post('cancel', 'Saved.')}>{invoices.length ? 'Close the rest' : 'Cancel'}</button>}
        </div>
        {quote && o.status === 'OPEN' && <p className="text-sm text-[#64748B]">The order keeps these prices, even if the price list changes before {showDate(o.validUntil)}.</p>}
      </div>
      <article className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-sm print:border-0 print:p-0">
        <header className="flex flex-wrap justify-between gap-6 border-b border-slate-300 pb-4">
          <div><h1 className="text-xl font-bold">{settings.invoice_legal_name || brand.name}</h1><p className="whitespace-pre-line text-slate-600">{settings.office_address}</p><p className="text-slate-600">{settings.contact_phone}</p></div>
          <div className="text-right"><h2 className="text-lg font-bold uppercase">{quote ? 'Quotation' : primary ? 'Sales order' : 'Secondary order'}</h2><p className="font-semibold">{o.number}</p><p>{showDate(o.createdAt)}</p>{quote && <p>Valid until {showDate(o.validUntil)}</p>}</div>
        </header>
        <section className="py-4 grid sm:grid-cols-2 gap-4"><div><p className="text-slate-500">For</p><p className="font-semibold">{o.customer}</p><p className="whitespace-pre-line">{o.customerAddress}</p><p>{o.customerPhone}</p>{o.customerGstin && <p>GSTIN: {o.customerGstin}</p>}</div>
          <div className="sm:text-right">{o.supplier && <p>Delivered by: <strong>{o.supplier}</strong></p>}<p>Contact: {o.who}</p>{o.quote && <p>Quotation: {o.quote}</p>}</div></section>
        <div className="overflow-x-auto"><table className="w-full text-left">
          <thead><tr className="border-y border-slate-300 text-slate-600"><th className="py-2 pr-2">Product</th><th className="pr-2 text-right">Quantity</th>{primary && <th className="pr-2 text-right print:hidden">Delivered</th>}<th className="pr-2 text-right">Rate</th><th className="pr-2 text-right">Disc. %</th><th className="pr-2 text-right">GST %</th><th className="text-right">Before tax</th></tr></thead>
          <tbody>{items.map((i) => <tr key={i.id} className="border-b border-slate-200"><td className="py-2 pr-2">{i.product} {i.packSize}{i.scheme && <span className="block text-xs text-slate-500">{i.scheme}</span>}</td><td className="pr-2 text-right">{i.quantity}</td>{primary && <td className={`pr-2 text-right print:hidden ${Number(i.delivered) < i.quantity ? 'text-amber-700' : 'text-green-700'}`}>{Number(i.delivered)}</td>}<td className="pr-2 text-right">{money(i.rate)}</td><td className="pr-2 text-right">{Number(i.discountPercent) === 100 ? 'Free' : Number(i.discountPercent)}</td><td className="pr-2 text-right">{Number(i.gstRate)}</td><td className="text-right">{money(i.taxable)}</td></tr>)}</tbody>
        </table></div>
        <div className="mt-4 sm:w-64 ml-auto space-y-1"><p className="flex justify-between"><span>Before tax</span><span>{money(o.taxable)}</span></p><p className="flex justify-between"><span>GST</span><span>{money(o.gst)}</span></p><p className="flex justify-between font-bold border-t border-slate-300 pt-1"><span>Total, about</span><span>{money(Number(o.taxable) + Number(o.gst))}</span></p></div>
        {o.notes && <p className="mt-4">{o.notes}</p>}
        <p className="mt-6 text-xs text-slate-500">This is not a tax invoice. Batch, final tax and rounding are on the invoice.</p>
      </article>
      {invoices.length > 0 && <div className="print:hidden"><Card title="Invoices"><ul className="text-sm space-y-1">{invoices.map((i) => <li key={i.id}>{office ? <Link className="text-secondary font-semibold" href={`/admin/billing/${i.id}`}>{i.number}</Link> : i.number}, {showDate(i.createdAt)}, {money(i.total)}{i.status === 'CANCELLED' && <span className="text-red-600"> cancelled</span>}</li>)}</ul></Card></div>}
    </div>
  );
}
