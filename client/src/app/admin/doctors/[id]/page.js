"use client";

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { apiJson } from '../../../../utils/api';
import { CUSTOMER_TYPES, showDate } from '../../../../utils/billing';
import { Contact, Facts, History } from '../../../../components/admin/History';
import { Documents, LinkButton, Picker, useAction, useApi } from '../../../../components/admin/kit';
import { Card, Notice, Table } from '../../../../components/admin/ui';

const RELATIONS = { PRACTISES_AT: 'Practises here', NEARBY_PHARMACY: 'Chemist nearby' };

export default function Doctor() {
  const { id } = useParams();
  const [data, reload, error] = useApi(`/api/crm/doctors/${id}`);
  const [customers] = useApi('/api/customers');
  const { notice, run } = useAction(reload);
  if (!data) return error ? <Notice notice={{ ok: false, text: error }} /> : <p className="text-sm text-[#64748B]">Loading...</p>;
  const { doctor: d, links } = data;
  const saveLinks = (next) => run(() => apiJson(`/api/doctors/${id}/links`, { method: 'PUT', body: next.map((l) => ({ customerId: l.id, relation: l.relation })) }), 'Connections saved.');
  return (
    <div className="space-y-6">
      <Link href="/admin/doctors" className="text-sm text-secondary font-semibold">All doctors</Link>
      <Notice notice={notice} />
      <Card title={d.name}>
        <Facts rows={[['Speciality', d.speciality], ['Qualification', d.qualification], ['Class', d.grade], ['Registration', [d.council, d.registrationNumber].filter(Boolean).join(' ')], ['Phone', d.phone && <Contact key="c" phone={d.phone} />], ['E-mail', d.email], ['Address', [d.address, d.city].filter(Boolean).join(', ')],
          ['Place', d.latitude && <a key="m" className="text-secondary font-semibold" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${d.latitude},${d.longitude}`}>Open map</a>]]} />
      </Card>
      <div className="grid xl:grid-cols-2 gap-6 items-start">
        <History items={data.timeline} target={{ doctorId: d.id }} run={run} />
        <div className="space-y-6">
          <Card title="Clinics, hospitals and chemists">
            <ul className="text-sm space-y-2 mb-4">{links.map((l) => <li key={l.id} className="flex flex-wrap items-center gap-3"><Link href={`/admin/customers/${l.id}`} className="font-semibold text-secondary">{l.name}</Link><span className="text-[#64748B]">{CUSTOMER_TYPES[l.type]}, {RELATIONS[l.relation].toLowerCase()}</span><LinkButton red onClick={() => saveLinks(links.filter((x) => x.id !== l.id))}>Remove</LinkButton></li>)}</ul>
            <Picker label="Connect with" placeholder="Type to connect a clinic, hospital or chemist" items={customers?.filter((c) => ['HOSPITAL', 'CLINIC', 'PHARMACY', 'INSTITUTION'].includes(c.type) && !links.some((l) => l.id === c.id))} detail={(c) => [CUSTOMER_TYPES[c.type], c.city].filter(Boolean).join(', ')} onPick={(c) => saveLinks([...links, { id: c.id, relation: c.type === 'PHARMACY' ? 'NEARBY_PHARMACY' : 'PRACTISES_AT' }])} />
          </Card>
          <Card title="Free samples received"><Table empty="None." rows={data.samples} head={['Day', 'Product', 'Batch', 'Packs']} row={(s) => [showDate(s.day), s.product, s.batchNumber, s.quantity]} /></Card>
          <Card title="Documents"><Documents type="DOCTOR" id={id} /></Card>
        </div>
      </div>
    </div>
  );
}
