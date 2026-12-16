"use client";

import { useEffect, useState } from 'react';
import { apiJson } from '../../../utils/api';
import { downloadCsv } from '../../../utils/csv';
import { Notice, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';
import { STATUS_LABELS, TYPE_LABELS } from '../../../components/admin/inquiryLabels';

const COLUMNS = ['id', 'createdAt', 'type', 'status', 'name', 'email', 'phone', 'subject', 'additionalInfo', 'message', 'notes'];

const Detail = ({ inquiry, onSave, onDelete, onLead }) => {
  const [notes, setNotes] = useState(inquiry.notes || '');
  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A]">{inquiry.subject || TYPE_LABELS[inquiry.type]}</h2>
          <p className="text-xs text-[#64748B] mt-1">{TYPE_LABELS[inquiry.type]} #{inquiry.id}, received {new Date(inquiry.createdAt).toLocaleString()}</p>
        </div>
        <label className="text-xs font-semibold text-[#475569]">
          Status
          <select className={`${inputCls} mt-1`} value={inquiry.status} onChange={(e) => onSave({ status: e.target.value })}>
            {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {inquiry.type === 'ADVERSE_EVENT' && inquiry.status !== 'CLOSED' && (
        <p className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-sm">Possible side effect. Pass this to the person responsible for medicine safety today. It can be deleted only once closed.</p>
      )}
      <dl className="grid sm:grid-cols-3 gap-4 text-sm">
        <div><dt className="text-xs text-[#64748B]">Name</dt><dd className="font-semibold">{inquiry.name || '-'}</dd></div>
        <div><dt className="text-xs text-[#64748B]">E-mail</dt><dd className="font-semibold break-all"><a className="text-secondary hover:underline" href={`mailto:${inquiry.email}`}>{inquiry.email}</a></dd></div>
        <div><dt className="text-xs text-[#64748B]">Phone</dt><dd className="font-semibold">{inquiry.phone ? <a className="text-secondary hover:underline" href={`tel:${inquiry.phone}`}>{inquiry.phone}</a> : '-'}</dd></div>
        {inquiry.additionalInfo && <div className="sm:col-span-3"><dt className="text-xs text-[#64748B]">Details</dt><dd>{inquiry.additionalInfo}</dd></div>}
      </dl>
      {inquiry.message && <div className="bg-[#FAFBFD] border border-[#E2E8F0] rounded-xl p-5 whitespace-pre-wrap text-sm leading-relaxed">{inquiry.message}</div>}
      <label className="block text-xs font-semibold text-[#475569]">
        Internal notes (never shown to the sender)
        <textarea rows={4} maxLength={5000} className={`${inputCls} mt-1 font-normal`} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <div className="flex justify-between gap-3">
        <button className={primaryBtn} disabled={notes === (inquiry.notes || '')} onClick={() => onSave({ notes })}>Save notes</button>
        <button className={plainBtn} onClick={onLead}>Make a lead</button>
        <button className="text-red-600 font-semibold text-sm" onClick={onDelete}>Delete</button>
      </div>
    </div>
  );
};

export default function AdminInquiries() {
  const [inquiries, setInquiries] = useState(null);
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [notice, setNotice] = useState(null);

  const replace = (updated) => setInquiries((list) => list.map((i) => (i.id === updated.id ? updated : i)));
  const fail = (e) => setNotice({ ok: false, text: e.message });

  const open = (inquiry) => {
    setSelectedId(inquiry.id);
    setNotice(null);
    if (!inquiry.read) apiJson(`/api/inquiries/${inquiry.id}/read`, { method: 'PUT' }).then(replace).catch(fail);
  };

  useEffect(() => {
    apiJson('/api/inquiries')
      .then((list) => {
        setInquiries(list);
        const wanted = Number(new URLSearchParams(window.location.search).get('id'));
        const match = list.find((i) => i.id === wanted);
        if (match) open(match);
      })
      .catch((e) => { setInquiries([]); fail(e); });
  }, []);

  if (!inquiries) return <p className="text-sm text-[#64748B]">Loading...</p>;

  const query = search.trim().toLowerCase();
  const visible = inquiries.filter((i) => (type ? i.type === type : i.type !== 'NEWSLETTER')
    && (!status || i.status === status)
    && (!query || [i.name, i.email, i.phone, i.subject, i.message].some((v) => v?.toLowerCase().includes(query))));
  const selected = inquiries.find((i) => i.id === selectedId);

  const save = (changes) => apiJson(`/api/inquiries/${selected.id}`, { method: 'PUT', body: changes })
    .then((updated) => { replace(updated); setNotice({ ok: true, text: 'Saved.' }); }).catch(fail);

  const toLead = () => apiJson('/api/crm/leads', { method: 'POST', body: { company: selected.name || selected.email, contactPerson: selected.name, phone: selected.phone, email: selected.email, interest: [selected.subject, selected.message].filter(Boolean).join(': ').slice(0, 1000), source: 'Website', inquiryId: selected.id } })
    .then(() => setNotice({ ok: true, text: 'The lead is on the Leads page.' })).catch((e) => setNotice({ ok: false, text: e.message.includes('conflicts') ? 'This inquiry already has a lead.' : e.message }));

  const remove = () => {
    if (!window.confirm('Delete this inquiry permanently?')) return;
    apiJson(`/api/inquiries/${selected.id}`, { method: 'DELETE' }).then(() => {
      setInquiries((list) => list.filter((i) => i.id !== selected.id));
      setSelectedId(null);
      setNotice({ ok: true, text: 'Deleted.' });
    }).catch(fail);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <input className={`${inputCls} !w-64`} placeholder="Search name, e-mail, message..." aria-label="Search inquiries" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className={`${inputCls} !w-auto`} aria-label="Type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All inquiries</option>
          {Object.entries(TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select className={`${inputCls} !w-auto`} aria-label="Status filter" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Any status</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button className={plainBtn} disabled={visible.length === 0} onClick={() => downloadCsv(`inquiries-${new Date().toISOString().slice(0, 10)}`, COLUMNS, visible)}>Export CSV ({visible.length})</button>
      </div>
      <Notice notice={notice} />
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm grid lg:grid-cols-[340px_1fr] overflow-hidden lg:h-[calc(100vh-230px)]">
        <ul className="border-r border-[#E2E8F0] overflow-y-auto max-h-80 lg:max-h-none">
          {visible.length === 0 && <li className="p-6 text-sm text-[#64748B]">No inquiries match.</li>}
          {visible.map((i) => (
            <li key={i.id}>
              <button onClick={() => open(i)} className={`w-full text-left p-4 border-b border-[#E2E8F0] hover:bg-[#FAFBFD] ${i.id === selectedId ? 'bg-[#EBF3F9]' : ''}`}>
                <span className="flex justify-between gap-2 text-sm">
                  <span className={`truncate ${i.read ? 'text-[#334155]' : 'font-bold text-[#0F172A]'}`}>{i.name || i.email}</span>
                  <span className="text-xs text-[#64748B] shrink-0">{new Date(i.createdAt).toLocaleDateString()}</span>
                </span>
                <span className="block text-xs text-[#64748B] truncate mt-0.5">{i.subject || TYPE_LABELS[i.type]}</span>
                <span className={`text-xs font-semibold ${i.type === 'ADVERSE_EVENT' && i.status !== 'CLOSED' ? 'text-red-600' : 'text-secondary'}`}>{TYPE_LABELS[i.type]}, {STATUS_LABELS[i.status].toLowerCase()}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="p-6 overflow-y-auto">
          {selected
            ? <Detail key={selected.id} inquiry={selected} onSave={save} onDelete={remove} onLead={toLead} />
            : <p className="text-sm text-[#64748B]">Select an inquiry to read it.</p>}
        </div>
      </div>
    </div>
  );
}
