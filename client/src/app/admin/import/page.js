"use client";

import { useState } from 'react';
import { apiJson } from '../../../utils/api';
import { CUSTOMER_TYPES } from '../../../utils/billing';
import { downloadCsv, parseCsv } from '../../../utils/csv';
import { AutoForm, Badge, LinkButton, Tabs, useAction, useApi } from '../../../components/admin/kit';
import { Card, Notice, Table, plainBtn, primaryBtn } from '../../../components/admin/ui';

/** Columns and one example line; the first columns are required. */
const LISTS = {
  products: { label: 'Products', required: ['name', 'category'], hint: 'Imported products are active at once and therefore appear on your website.', example: { name: 'Example 500', category: 'Tablets', packSize: '10 x 10', brand: 'Example', genericName: 'Paracetamol', dosageForm: 'Tablet', strength: '500 mg', sku: 'EX500', barcode: '', hsnCode: '3004', gstRate: '5', mrp: '105', ptr: '80', pts: '72', manufacturer: '', reorderLevel: '100', description: '' } },
  customers: { label: 'Customers', required: ['name', 'type'], hint: `type is one of: ${Object.keys(CUSTOMER_TYPES).join(', ')}. stateCode is the two-digit GST code; with a GSTIN it is not needed. repEmail is the sign-in address of the representative.`, example: { name: 'Example Medicos', type: 'PHARMACY', contactPerson: '', phone: '9800000000', email: '', address: '', city: 'Delhi', pincode: '110001', stateCode: '07', gstin: '', drugLicense: 'DL-123', licenseExpiry: '2028-03-31', creditLimit: '50000', territory: '', repEmail: '' } },
  doctors: { label: 'Doctors', required: ['name'], hint: 'grade is A, B or C. territory must exist under Organisation.', example: { name: 'Dr. Example', speciality: 'Cardiology', qualification: 'MD', registrationNumber: '', council: '', grade: 'A', phone: '', email: '', address: '', city: 'Delhi', territory: '', repEmail: '' } },
};

const Import = ({ type }) => {
  const { label, example, hint, required } = LISTS[type];
  const [rows, setRows] = useState(null);
  const [errors, setErrors] = useState([]);
  const { notice, setNotice, run } = useAction();
  const choose = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    setErrors([]); setRows(null); setNotice(null);
    if (!file) return;
    const list = parseCsv(await file.text());
    const unknown = Object.keys(list[0] || {}).filter((k) => !(k in example)), missing = required.filter((k) => !(k in (list[0] || {})));
    if (missing.length || !list.length) setNotice({ ok: false, text: list.length ? `These columns are missing: ${missing.join(', ')}. Use the template.` : 'The file has no lines.' });
    else { setRows(list); if (unknown.length) setNotice({ ok: false, text: `These columns are not known and will be ignored: ${unknown.join(', ')}` }); }
  };
  const send = () => run(async () => {
    const r = await apiJson(`/api/import/${type}`, { method: 'POST', body: rows });
    setErrors(r.errors);
    if (r.errors.length) throw new Error('Nothing was imported. Correct these lines in your file and choose it again.');
    setRows(null);
    return r;
  }, (r) => `${r.imported} ${label.toLowerCase()} imported.`);
  return (
    <Card title={`Import ${label.toLowerCase()}`}>
      <Notice notice={notice} />
      {errors.length > 0 && <ul className="my-4 text-sm text-red-700 list-disc pl-5">{errors.map((x) => <li key={x}>{x}</li>)}</ul>}
      <ol className="text-sm space-y-4 my-4 list-decimal pl-5">
        <li>Download the template and fill it in Excel or Google Sheets. <button className={`${plainBtn} !py-1.5 ml-2`} onClick={() => downloadCsv(`${type}-template`, Object.keys(example), [example])}>Template (CSV)</button><p className="text-xs text-[#64748B] mt-1">Required: {required.join(', ')}. {hint}</p></li>
        <li>Save it as &quot;CSV UTF-8&quot; and choose the file. <input type="file" accept=".csv,text/csv" aria-label={`File with ${label.toLowerCase()}`} onChange={choose} className="block mt-2" /></li>
        {rows && <li>{rows.length} lines found, the first is {rows[0].name}. <button className={`${primaryBtn} !py-1.5 ml-2`} onClick={send}>Import {rows.length} lines</button></li>}
      </ol>
      <p className="text-xs text-[#64748B]">If one line has a mistake, no line is imported. Nothing that exists is changed.</p>
    </Card>
  );
};

const EVENTS = { 'invoice.created': 'Invoice issued', 'invoice.cancelled': 'Invoice cancelled', 'payment.received': 'Payment received', 'order.approved': 'Order approved', 'customer.approved': 'Customer approved' };
const Connect = () => {
  const [data, reload, error] = useApi('/api/webhooks');
  const { notice, run } = useAction(reload);
  const [secret, setSecret] = useState('');
  const add = async (v) => { const r = await run(() => apiJson('/api/webhooks', { method: 'POST', body: v }), 'Connection added.'); if (r) setSecret(r.secret); return r; };
  return (
    <div className="space-y-6">
      <Notice notice={notice || (error && { ok: false, text: error })} />
      <Card title="Send events to other software">
        <p className="text-sm text-[#64748B] mb-4">For your accounting, ERP or WhatsApp provider, if it can receive &quot;webhooks&quot;, or a service such as Zapier in between. Every message is signed, and repeated for some hours if the other side does not answer. Data of customers leaves this system: agree on data protection with the receiver first.</p>
        <AutoForm submit="Connect" onSave={add} fields={[{ name: 'url', label: 'Address (https://...)', type: 'url', required: true, wide: true, maxLength: 500 }, { name: 'events', label: 'Send when', type: 'multi', options: Object.entries(EVENTS) }]} />
        {secret && <p className="mt-4 p-4 bg-amber-50 rounded-xl text-sm">Key for checking the signature (header X-Signature, HMAC-SHA256). It is shown only now: <code className="block mt-1 break-all font-bold">{secret}</code></p>}
      </Card>
      <Card title="Connections"><Table empty="None." rows={data?.hooks} head={['Address', 'Events', '']} row={(h) => [h.url, h.events.split(',').map((x) => EVENTS[x]).join(', '), <LinkButton key="d" red onClick={() => window.confirm('Remove this connection?') && run(() => apiJson(`/api/webhooks/${h.id}`, { method: 'DELETE' }), 'Removed.')}>Remove</LinkButton>]} /></Card>
      <Card title="Last messages"><Table empty="Nothing sent yet." rows={data?.deliveries} head={['Time', 'Event', 'Status', 'Tries', 'Problem']} row={(d) => [new Date(d.createdAt).toLocaleString('en-IN'), EVENTS[d.event], <Badge key="b" value={d.status} />, d.attempts, d.lastError || '-']} /></Card>
    </div>
  );
};

export default function ImportPage() {
  const [tab, setTab] = useState('products');
  return <div className="space-y-5"><Tabs tabs={{ ...Object.fromEntries(Object.entries(LISTS).map(([k, v]) => [k, v.label])), connect: 'Other software' }} value={tab} onChange={setTab} />{tab === 'connect' ? <Connect /> : <Import key={tab} type={tab} />}</div>;
}
