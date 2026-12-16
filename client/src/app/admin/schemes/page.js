"use client";

import { useState } from 'react';
import { apiJson } from '../../../utils/api';
import { CUSTOMER_TYPES, TRADE_TYPES, isoDay, money, showDate } from '../../../utils/billing';
import { hasRole } from '../../../components/admin/roles';
import { AutoForm, Badge, LinkButton, options, useAction, useApi } from '../../../components/admin/kit';
import { Card, Field, Notice, Table, inputCls, primaryBtn } from '../../../components/admin/ui';

export default function Schemes() {
  const [list, reload, error] = useApi('/api/schemes');
  const [products] = useApi('/api/catalogue');
  const [me] = useApi('/api/account');
  const { notice, run } = useAction(reload);
  const [kind, setKind] = useState('');
  const free = kind === 'FREE_GOODS';
  const save = async (v) => {
    const ok = await run(() => apiJson('/api/schemes', { method: 'POST', body: { ...v, kind } }), 'Sent for the finance and tax check.');
    if (ok) setKind('');
    return ok;
  };
  return (
    <div className="space-y-6">
      <Notice notice={notice || (error && { ok: false, text: error })} />
      {hasRole(me, 'SABM') && (!kind ? <button className={primaryBtn} onClick={() => setKind('FREE_GOODS')}>New scheme</button> : (
        <Card title="New scheme">
          <div className="max-w-sm mb-4"><Field label="Kind"><select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)}><option value="FREE_GOODS">Free packs (10+1), also of another product</option><option value="PERCENT">Percent discount from a quantity (slab)</option></select></Field></div>
          <AutoForm key={kind} submit="Send for approval" onSave={save} onCancel={() => setKind('')} fields={[
            { name: 'name', label: 'Name', required: true }, { name: 'productId', label: 'Product (empty = every product)', options: options(products), id: true }, { name: 'minQuantity', label: free ? 'For every ... packs bought' : 'From ... packs', type: 'number', min: 1, step: 1, required: true },
            ...(free ? [{ name: 'freeQuantity', label: 'Free packs', type: 'number', min: 1, step: 1, required: true }, { name: 'freeProductId', label: 'Free product (empty = the same)', options: options(products), id: true }] : [{ name: 'discountPercent', label: 'Discount %', type: 'number', min: 0.01, max: 90, required: true }]),
            { name: 'fromDay', label: 'First day', type: 'date', required: true, defaultValue: isoDay() }, { name: 'toDay', label: 'Last day', type: 'date', required: true }, { name: 'customerTypes', label: 'For', type: 'multi', options: TRADE_TYPES },
            { name: 'taxNote', label: 'Tax treatment, checked with your accountant (GST on free goods and discounts)', required: true, wide: true, maxLength: 500 }]} />
          <p className="text-xs text-[#64748B] mt-4">For several slabs, make one scheme per slab. An order line gets one scheme: the one that is worth most to the customer. Schemes are for the trade only, never for doctors.</p>
        </Card>
      ))}
      <Card title="Schemes">
        <Table empty="No schemes." rows={list} head={['Name', 'Rule', 'For', 'Valid', 'Status', 'Orders', 'Order value', 'Cost of the scheme', '']} row={(s) => [<strong key="n">{s.name}</strong>,
          `${s.product || 'Every product'}: ${s.kind === 'PERCENT' ? `${Number(s.discountPercent)}% from ${s.minQuantity}` : `${s.minQuantity}+${s.freeQuantity}${s.freeProduct ? ` (${s.freeProduct})` : ''}`}`, s.customerTypes.split(',').map((x) => CUSTOMER_TYPES[x]).join(', '), <span key="v" className="whitespace-nowrap">{showDate(s.fromDay)} to {showDate(s.toDay)}</span>,
          <Badge key="b" value={s.status} />, s.orders, money(s.orderValue), money(s.cost), s.status === 'APPROVED' && hasRole(me, 'SAB') ? <LinkButton key="x" red onClick={() => window.confirm(`Stop ${s.name}? Existing orders keep it.`) && run(() => apiJson(`/api/schemes/${s.id}/stop`, { method: 'POST' }), 'Stopped.')}>Stop</LinkButton> : '']} />
      </Card>
    </div>
  );
}
