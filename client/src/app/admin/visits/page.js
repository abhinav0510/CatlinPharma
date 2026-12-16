"use client";

import { useEffect, useState } from 'react';
import { CUSTOMER_TYPES, isoDay, showDate } from '../../../utils/billing';
import { downloadCsv } from '../../../utils/csv';
import { Badge, Period, Tabs, Warnings, useApi, words } from '../../../components/admin/kit';
import { Card, Field, Notice, Table, inputCls, plainBtn } from '../../../components/admin/ui';

const time = (v) => (v ? new Date(v).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-');
const map = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;
const VISIT_COLUMNS = ['day', 'who', 'name', 'type', 'checkInAt', 'checkOutAt', 'minutes', 'planned', 'outcome', 'products', 'samples', 'jointWith', 'notes', 'flags', 'distanceM', 'inLat', 'inLng'];

const Today = () => {
  const [day, setDay] = useState(isoDay());
  const [team, , error] = useApi(`/api/field/team?day=${day}`);
  return (
    <div className="space-y-5">
      <Field label="Day"><input type="date" className={`${inputCls} !w-auto`} value={day} onChange={(e) => e.target.value && setDay(e.target.value)} /></Field>
      <Notice notice={error && { ok: false, text: error }} />
      <Card><Table empty="No field staff in your team. Give people the role Medical representative and a manager under Organisation." rows={team} head={['Name', 'Territory', 'Day', 'Planned', 'Visits', 'Warnings', 'Last visit', 'Report']} row={(p) => [
        <strong key="n">{p.name}</strong>, p.territory || '-', p.onLeave ? `On leave (${p.onLeave.toLowerCase()})` : p.startAt ? `${time(p.startAt)} to ${p.endAt ? time(p.endAt) : 'now'}` : <span key="d" className="text-amber-700">Not started</span>,
        p.planned, p.visits, p.warnings ? <span key="w" className="text-amber-700 font-semibold">{p.warnings}</span> : 0, time(p.lastVisit), p.report ? <Badge key="r" value={p.report} /> : '-']} /></Card>
    </div>
  );
};

const Visits = () => {
  const [filter, setFilter] = useState({ from: isoDay(), to: isoDay(), user: '', warnings: false });
  const [org] = useApi('/api/org');
  const [list, , error] = useApi(`/api/field/visits?from=${filter.from}&to=${filter.to}${filter.user ? `&userId=${filter.user}` : ''}`);
  useEffect(() => { Promise.resolve().then(() => { const user = new URLSearchParams(window.location.search).get('user'); if (user) setFilter((f) => ({ ...f, user })); }); }, []);
  const shown = list?.filter((v) => !filter.warnings || v.flags);
  return (
    <div className="space-y-5">
      <Period value={filter} onChange={setFilter}>
        {org?.staff.length > 1 && <Field label="Person"><select className={inputCls} value={filter.user} onChange={(e) => setFilter({ ...filter, user: e.target.value })}><option value="">Everyone</option>{org.staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>}
        <label className="flex items-center gap-2 text-sm pb-2.5"><input type="checkbox" checked={filter.warnings} onChange={(e) => setFilter({ ...filter, warnings: e.target.checked })} /> Only with warnings</label>
        <button className={plainBtn} disabled={!shown?.length} onClick={() => downloadCsv(`visits-${filter.from}-to-${filter.to}`, VISIT_COLUMNS, shown)}>Download (CSV)</button>
      </Period>
      <Notice notice={error && { ok: false, text: error }} />
      <Card>
        <Table empty="No visits." rows={shown} head={['Day', 'Who', 'Visited', 'Time', 'Result', 'Products and notes', 'Location']} row={(v) => [
          showDate(v.day), v.who, <span key="n"><strong>{v.name}</strong><span className="block text-xs text-[#64748B]">{v.type === 'DOCTOR' ? 'Doctor' : CUSTOMER_TYPES[v.type]}{v.planned ? ', planned' : ', not planned'}</span></span>,
          <span key="t" className="whitespace-nowrap">{time(v.checkInAt)}<span className="block text-xs text-[#64748B]">{v.checkOutAt ? `${v.minutes} min` : 'still open'}</span></span>, words(v.outcome),
          <span key="p" className="block max-w-xs"><strong>{v.products}</strong> {v.notes}{v.samples && ` (${v.samples} samples)`}{v.jointWith && ` Joint visit with ${v.jointWith}.`}</span>,
          <span key="l">{v.inLat && <a className="text-secondary font-semibold" target="_blank" rel="noreferrer" href={map(v.inLat, v.inLng)}>Map</a>} <Warnings flags={v.flags} />{v.distanceM !== null && <span className="block text-xs text-[#64748B]">{v.distanceM} m from the known place</span>}</span>]} />
        <p className="text-xs text-[#64748B] mt-4">A warning is a reason to ask, not a proof. The known place of a doctor or shop is set by the first approved visit.</p>
      </Card>
    </div>
  );
};

const Attendance = () => {
  const [period, setPeriod] = useState({ from: `${isoDay().slice(0, 8)}01`, to: isoDay() });
  const [list, , error] = useApi(`/api/field/attendance?${new URLSearchParams(period)}`);
  return (
    <div className="space-y-5">
      <Period value={period} onChange={setPeriod}><button className={plainBtn} disabled={!list?.length} onClick={() => downloadCsv(`attendance-${period.from}-to-${period.to}`, ['day', 'name', 'startAt', 'endAt', 'minutes'], list)}>Download (CSV)</button></Period>
      <Notice notice={error && { ok: false, text: error }} />
      <Card><Table empty="No working days in this period." rows={list} head={['Day', 'Name', 'Start', 'End', 'Hours', 'Place']} row={(a) => [showDate(a.day), a.name, time(a.startAt), time(a.endAt), a.minutes === null ? '-' : (a.minutes / 60).toFixed(1), a.startLat ? <a key="m" className="text-secondary font-semibold" target="_blank" rel="noreferrer" href={map(a.startLat, a.startLng)}>Map</a> : 'No location']} /></Card>
    </div>
  );
};

export default function TeamActivity() {
  const [tab, setTab] = useState('day');
  useEffect(() => { Promise.resolve().then(() => { if (new URLSearchParams(window.location.search).get('user')) setTab('visits'); }); }, []);
  return <div className="space-y-5"><Tabs tabs={{ day: 'One day', visits: 'Visits', attendance: 'Attendance' }} value={tab} onChange={setTab} />{tab === 'day' ? <Today /> : tab === 'visits' ? <Visits /> : <Attendance />}</div>;
}
