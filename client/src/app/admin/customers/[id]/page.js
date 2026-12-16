"use client";

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CUSTOMER_TYPES, money, showDate } from '../../../../utils/billing';
import { hasRole } from '../../../../components/admin/roles';
import { Contact, Facts, History } from '../../../../components/admin/History';
import { Badge, Documents, useAction, useApi } from '../../../../components/admin/kit';
import { Card, Notice, Table } from '../../../../components/admin/ui';

export default function Customer() {
  const { id } = useParams();
  const [data, reload, error] = useApi(`/api/crm/customers/${id}`);
  const [me] = useApi('/api/account');
  const { notice, run } = useAction(reload);
  if (!data) return error ? <Notice notice={{ ok: false, text: error }} /> : <p className="text-sm text-[#64748B]">Loading...</p>;
  const c = data.customer;
  const office = hasRole(me, 'SAB');
  return (
    <div className="space-y-6">
      <Link href="/admin/customers" className="text-sm text-secondary font-semibold">All customers</Link>
      <Notice notice={notice} />
      <Card title={c.name}>
        <p className="mb-4"><Badge value={c.status} /> {c.decisionNote}</p>
        <Facts rows={[['Type', CUSTOMER_TYPES[c.type]], ['Contact', c.contactPerson], ['Phone', c.phone && <Contact key="p" phone={c.phone} />], ['E-mail', c.email], ['Address', [c.address, c.city, c.pincode].filter(Boolean).join(', ')], ['GSTIN', c.gstin],
          ['Drug licence', c.drugLicense && `${c.drugLicense}${c.licenseExpiry ? `, valid until ${showDate(c.licenseExpiry)}` : ''}`], ['Money due', money(data.due)], ['Credit limit', c.creditLimit > 0 ? money(c.creditLimit) : 'No limit'], ['Supplied by', data.supplier && <Link key="s" className="text-secondary font-semibold" href={`/admin/customers/${data.supplier.id}`}>{data.supplier.name}</Link>]]} />
      </Card>
      <div className="grid xl:grid-cols-2 gap-6 items-start">
        <History items={data.timeline} target={{ customerId: c.id }} run={run} />
        <div className="space-y-6">
          <Card title="Orders"><Table empty="No orders." rows={data.orders} head={['Number', 'Date', 'Before tax', 'Status']} row={(o) => [<Link key="n" className="text-secondary font-semibold" href={`/admin/orders/${o.id}`}>{o.number}</Link>, showDate(o.createdAt), money(o.taxable), <Badge key="b" value={o.status} />]} /></Card>
          <Card title="Invoices"><Table empty="No invoices." rows={data.invoices} head={['Number', 'Date', 'Total', 'Due']} row={(i) => [office ? <Link key="n" className="text-secondary font-semibold" href={`/admin/billing/${i.id}`}>{i.number}</Link> : i.number, showDate(i.createdAt), money(i.total), i.status === 'CANCELLED' ? 'Cancelled' : money(i.due)]} /></Card>
          {data.doctors.length > 0 && <Card title="Doctors"><ul className="text-sm space-y-1">{data.doctors.map((d) => <li key={d.id}>{d.name} <span className="text-[#64748B]">{d.speciality}</span></li>)}</ul></Card>}
          {data.supplies.length > 0 && <Card title="Supplies these shops"><ul className="text-sm space-y-1">{data.supplies.map((s) => <li key={s.id}><Link className="text-secondary font-semibold" href={`/admin/customers/${s.id}`}>{s.name}</Link> <span className="text-[#64748B]">{CUSTOMER_TYPES[s.type]}</span></li>)}</ul></Card>}
          <Card title="Documents (licence, GST certificate...)"><Documents type="CUSTOMER" id={id} /></Card>
        </div>
      </div>
    </div>
  );
}
