"use client";

import { useState } from 'react';
import Link from 'next/link';
import { apiJson } from '../../../utils/api';
import { showDate } from '../../../utils/billing';
import { downloadCsv } from '../../../utils/csv';
import { Card, Field, Notice, Table, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const COLUMNS = ['customerName', 'customerPhone', 'customerAddress', 'number', 'createdAt', 'quantity', 'returnedQuantity'];

/** Finds every buyer of a batch, and every batch that contains a material lot. */
export default function Recall({ lots, mayBlock }) {
  const [batch, setBatch] = useState('');
  const [found, setFound] = useState(null);
  const [affected, setAffected] = useState(null);
  const [notice, setNotice] = useState(null);
  const fail = (e) => setNotice({ ok: false, text: e.message });

  const search = (number = batch) => apiJson(`/api/production/recall?${new URLSearchParams({ batch: number })}`).then((r) => { setFound(r); setBatch(number); }).catch(fail);
  const block = async (id, reason, text) => {
    try {
      await apiJson(`/api/production/recall/${id}`, { method: 'POST', body: { reason } });
      await search();
      setNotice({ ok: true, text });
    } catch (e) {
      fail(e);
    }
  };

  return (
    <>
      <Notice notice={notice} />
      <Card title="Who bought this batch?">
        <form onSubmit={(e) => { e.preventDefault(); setNotice(null); search(); }} className="flex flex-wrap gap-4 items-end">
          <Field label="Batch number"><input required className={inputCls} value={batch} onChange={(e) => setBatch(e.target.value)} /></Field>
          <button className={primaryBtn}>Search</button>
        </form>
        {found?.length === 0 && <p className="text-sm text-[#64748B] mt-4">No released batch has this number.</p>}
      </Card>
      {found?.map(({ batch: b, productName, sales }) => (
        <Card key={b.id} title={`${productName}, batch ${b.batchNumber}`}>
          <p className="text-sm mb-4">{b.quantity} packs still in stock, {sales.reduce((n, s) => n + s.quantity - s.returnedQuantity, 0)} packs with customers. Expiry {showDate(b.expiryDate)}.</p>
          {b.blockedReason && <p className="text-sm font-semibold text-red-600 mb-4">Blocked, cannot be sold: {b.blockedReason}</p>}
          <Table empty="Nothing of this batch was sold." rows={sales.map((s, id) => ({ ...s, id }))} head={['Customer', 'Phone', 'Address', 'Invoice', 'Date', 'Packs', 'Returned']} row={(s) => [s.customerName, s.customerPhone || '-', s.customerAddress || '-', s.number, showDate(s.createdAt), s.quantity, s.returnedQuantity]} />
          <div className="flex flex-wrap gap-3 mt-5 items-end">
            {sales.length > 0 && <button className={plainBtn} onClick={() => downloadCsv(`recall-${b.batchNumber}`, COLUMNS, sales)}>Customer list (CSV)</button>}
            {mayBlock && (b.blockedReason
              ? <button className={plainBtn} onClick={() => window.confirm(`Allow batch ${b.batchNumber} to be sold again?`) && block(b.id, '', 'The batch can be sold again.')}>Lift the block</button>
              : <form className="flex flex-wrap gap-3 items-end" onSubmit={(e) => { e.preventDefault(); block(b.id, new FormData(e.currentTarget).get('reason'), 'The batch is blocked.'); }}>
                <Field label="Reason for the recall or block"><input name="reason" required maxLength={500} className={inputCls} /></Field>
                <button className="bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm">Block the batch</button>
              </form>)}
          </div>
        </Card>
      ))}
      <Card title="Which batches contain this material lot?">
        <Field label="Material lot">
          <select className={`${inputCls} max-w-xl`} defaultValue="" onChange={(e) => apiJson(`/api/production/lots/${e.target.value}/batches`).then(setAffected).catch(fail)}>
            <option value="" disabled>Choose...</option>{lots.map((l) => <option key={l.id} value={l.id}>{l.materialName}, lot {l.lotNumber}, {l.supplier}</option>)}
          </select>
        </Field>
        {affected && <div className="mt-4"><Table empty="This lot was not used." rows={affected} head={['Batch', 'Product', 'Made on', '']} row={(b) => [
          <Link key="b" href={`/admin/production/${b.id}`} className="text-secondary font-semibold">{b.batchNumber}</Link>, b.productName, showDate(b.mfgDate),
          b.status === 'RELEASED' && <button key="s" className="text-secondary font-semibold" onClick={() => search(b.batchNumber)}>Show buyers</button>,
        ]} /></div>}
      </Card>
    </>
  );
}
