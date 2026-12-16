"use client";

import { useState } from 'react';
import { apiJson } from '../../../utils/api';
import { isoDay, showDate } from '../../../utils/billing';
import { hasRole } from '../../../components/admin/roles';
import { AutoForm, Badge, Documents, LinkButton, openDocument, options, useAction, useApi } from '../../../components/admin/kit';
import { Card, Notice, Table, plainBtn, primaryBtn } from '../../../components/admin/ui';

const KINDS = { VISUAL_AID: 'Visual aid', BROCHURE: 'Brochure', CATALOGUE: 'Product catalogue', PRESENTATION: 'Presentation', LEAVE_BEHIND: 'Leave-behind' };

export default function Promotion() {
  const [data, reload, error] = useApi('/api/promo');
  const [me] = useApi('/api/account');
  const { notice, run } = useAction(reload);
  const [form, setForm] = useState(null);
  const [files, setFiles] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const author = hasRole(me, 'SAMQ'), checker = hasRole(me, 'SAQ');
  const create = async (v) => {
    const r = await run(() => apiJson('/api/promo/materials', { method: 'POST', body: { ...v, replacesId: form.replacesId } }), 'Draft saved. Now add the file and send it for approval.');
    if (r) { setForm(null); setFiles(r.id); }
    return r;
  };
  const submit = async (id) => { if (await run(() => apiJson(`/api/promo/materials/${id}/submit`, { method: 'POST' }), 'Sent to Quality for approval.')) setFiles(null); };
  const editable = (m) => m.userId === me?.id && ['DRAFT', 'REJECTED'].includes(m.status);
  return (
    <div className="space-y-6">
      <Notice notice={notice || (error && { ok: false, text: error })} />
      {author && !form && <div className="flex gap-3"><button className={primaryBtn} onClick={() => setForm({})}>New material</button><button className={plainBtn} onClick={() => setCampaign({})}>New campaign</button></div>}
      {form && <Card title={form.replacesId ? `New version of ${form.title}` : 'New material'}><AutoForm key={form.replacesId || 'new'} initial={form} submit="Save draft" onSave={create} onCancel={() => setForm(null)} fields={[
        { name: 'title', label: 'Title', required: true }, { name: 'kind', label: 'Kind', options: Object.entries(KINDS), required: true }, ...(form.replacesId ? [] : [{ name: 'productId', label: 'Product', options: options(data?.products), id: true, required: true }]), { name: 'campaignId', label: 'Campaign', options: options(data?.campaigns), id: true }, { name: 'validUntil', label: 'Valid until', type: 'date', min: isoDay(), required: true },
        { name: 'claimReference', label: 'Where the claims come from (section of the approved product information, studies)', type: 'textarea', required: true }]} />
        <p className="text-xs text-[#64748B] mt-4">Every claim must agree with the approved product information. Comparisons must be factual, and words like &quot;safe&quot; or &quot;new&quot; need a basis (UCPMP 2024).</p></Card>}
      {campaign && <Card title={campaign.id ? `Edit ${campaign.name}` : 'New campaign'}><AutoForm key={campaign.id || 'new'} initial={campaign} onCancel={() => setCampaign(null)} onSave={async (v) => { const ok = await run(() => apiJson('/api/promo/campaigns', { method: 'POST', body: { ...v, id: campaign.id } }), 'Campaign saved.'); if (ok) setCampaign(null); return ok; }} fields={[{ name: 'name', label: 'Name', required: true }, { name: 'fromDay', label: 'First day', type: 'date', required: true }, { name: 'toDay', label: 'Last day', type: 'date', required: true }, { name: 'objective', label: 'Objective', type: 'textarea' }]} /></Card>}
      {files && <Card title="File of the draft"><Documents key={files} type="MATERIAL" id={files} /><div className="flex gap-3 mt-4"><button className={primaryBtn} onClick={() => submit(files)}>Send for approval</button><button className={plainBtn} onClick={() => setFiles(null)}>Close</button></div></Card>}
      <Card title="Material">
        <Table empty="No approved material yet." rows={data?.materials} head={['Title', 'Kind', 'Product', 'Campaign', 'Valid until', 'Status', 'Shown', '']} row={(m) => [<span key="t"><strong>{m.title}</strong> v{m.version}<span className="block text-xs text-[#64748B]">{m.who}{m.decisionNote && `. Note: ${m.decisionNote}`}</span></span>, KINDS[m.kind], m.product, m.campaign || '-', <span key="v" className={m.validUntil < isoDay() ? 'text-red-600 font-semibold' : ''}>{showDate(m.validUntil)}</span>, <Badge key="b" value={m.status} />, m.shown,
          <span key="a" className="whitespace-nowrap">{m.documentId && <LinkButton onClick={() => run(() => openDocument(m.documentId))}>Open</LinkButton>}{editable(m) && <LinkButton onClick={() => setFiles(m.id)}>File and approval</LinkButton>}{author && m.status === 'APPROVED' && <LinkButton onClick={() => setForm({ replacesId: m.id, title: m.title, kind: m.kind, campaignId: m.campaignId, claimReference: m.claimReference })}>New version</LinkButton>}{checker && m.status === 'APPROVED' && <LinkButton red onClick={() => window.confirm('Withdraw it? Representatives can no longer open it.') && run(() => apiJson(`/api/promo/materials/${m.id}/withdraw`, { method: 'POST' }), 'Withdrawn.')}>Withdraw</LinkButton>}</span>]} />
      </Card>
      <Card title="Campaigns"><Table empty="No campaigns." rows={data?.campaigns} head={['Name', 'Objective', 'Period', 'Times shown', 'Doctors reached', '']} row={(c) => [<strong key="n">{c.name}</strong>, c.objective || '-', `${showDate(c.fromDay)} to ${showDate(c.toDay)}`, c.shown, c.doctors, author ? <LinkButton key="e" onClick={() => setCampaign(c)}>Edit</LinkButton> : '']} /></Card>
    </div>
  );
}
