"use client";

import { useEffect, useMemo, useState } from 'react';
import { apiJson } from '../../../utils/api';
import { CUSTOMER_TYPES, isoDay } from '../../../utils/billing';
import { Badge, LinkButton, Picker, Tabs, useAction, useApi, words } from '../../../components/admin/kit';
import { Card, Field, Notice, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';

const ACTIVITIES = ['MEETING', 'TRAINING', 'TRAVEL', 'OFFICE', 'HOLIDAY'];
const iso = (d) => isoDay(d);
const daysOf = (month) => {
  const [y, m] = month.split('-').map(Number);
  return Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => iso(new Date(y, m - 1, i + 1)));
};
const dayName = (d) => new Date(`${d}T00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit' });
const withKey = (e) => ({ ...e, key: crypto.randomUUID() });

export default function TourPlan() {
  const [month, setMonth] = useState(isoDay().slice(0, 7));
  const [userId, setUserId] = useState('');
  const [view, setView] = useState('month');
  const [day, setDay] = useState(isoDay());
  const [changed, setChanged] = useState(null); // entries with changes that are not stored yet
  const [org] = useApi('/api/org');
  const [me] = useApi('/api/account');
  const [today] = useApi('/api/field/today'); // doctors and customers of this person
  const [beats, reloadBeats] = useApi('/api/field/beats');
  const [stored, reload] = useApi(`/api/field/plans/${month}${userId ? `?userId=${userId}` : ''}`);
  const { notice, setNotice, run } = useAction(reload);
  const [beat, setBeat] = useState(null);

  useEffect(() => { Promise.resolve().then(() => setUserId(new URLSearchParams(window.location.search).get('user') || '')); }, []);

  const places = useMemo(() => [
    ...(today?.doctors || []).map((d) => ({ id: d.id, key: `d${d.id}`, name: d.name, doctorId: d.id, customerId: null, detail: [d.speciality, d.city].filter(Boolean).join(', ') })),
    ...(today?.customers || []).map((c) => ({ id: c.id, key: `c${c.id}`, name: c.name, doctorId: null, customerId: c.id, detail: [CUSTOMER_TYPES[c.type], c.city].filter(Boolean).join(', ') })),
  ], [today]);
  const nameOf = (e) => e.name || places.find((p) => (e.doctorId ? p.doctorId === e.doctorId : p.customerId === e.customerId))?.name;

  const plan = stored?.plan;
  const own = !userId || Number(userId) === me?.id;
  const editable = own && (!plan || ['DRAFT', 'REJECTED'].includes(plan.status));
  const entries = changed || (stored?.entries || []).map((e) => ({ ...e, key: e.id }));
  const all = daysOf(month);
  const week = (() => { const d = new Date(`${day}T00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i))); })();
  const days = view === 'month' ? all : view === 'week' ? week.filter((d) => d.startsWith(month)) : [day];

  const add = (list) => setChanged([...entries, ...list.filter((n) => n.activity !== 'VISIT' || !entries.some((e) => e.day === n.day && e.doctorId === n.doctorId && e.customerId === n.customerId && e.activity === 'VISIT')).map(withKey)]);
  const save = async () => {
    const ok = await run(() => apiJson(`/api/field/plans/${month}`, { method: 'PUT', body: entries.map(({ day: d, activity, doctorId, customerId, note }) => ({ day: d, activity, doctorId, customerId, note })) }), 'Plan saved.');
    if (ok) setChanged(null);
    return ok;
  };
  const submit = async () => {
    if (changed && !(await save())) return;
    run(() => apiJson(`/api/field/plans/${month}/submit`, { method: 'POST' }), 'Plan sent to your manager.');
  };
  const change = (action) => { if (changed && !window.confirm('Discard the changes that are not saved?')) return; setChanged(null); setNotice(null); action(); };
  const saveBeat = () => run(async () => { await apiJson('/api/field/beats', { method: 'POST', body: { id: beat.id, name: beat.name, stops: beat.stops.map(({ doctorId, customerId }) => ({ doctorId, customerId })) } }); await reloadBeats(); setBeat(null); }, 'Beat saved.');

  const visits = entries.filter((e) => e.activity === 'VISIT');
  return (
    <div className="space-y-5">
      <Notice notice={notice} />
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Month"><input type="month" className={inputCls} value={month} onChange={(e) => e.target.value && change(() => { setMonth(e.target.value); setDay(`${e.target.value}-01`); })} /></Field>
        {org?.staff.length > 1 && <Field label="Person"><select className={inputCls} value={userId} onChange={(e) => change(() => setUserId(e.target.value))}><option value="">My own plan</option>{org.staff.filter((s) => s.id !== me?.id).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>}
        <Tabs tabs={{ month: 'Month', week: 'Week', day: 'Day' }} value={view} onChange={setView} />
        {view !== 'month' && <Field label={view === 'week' ? 'Week of' : 'Day'}><input type="date" min={all[0]} max={all.at(-1)} className={inputCls} value={day} onChange={(e) => e.target.value && setDay(e.target.value)} /></Field>}
        <div className="flex flex-wrap items-center gap-3 lg:ml-auto">{plan && <Badge value={plan.status} />}
          {editable && <><button className={plainBtn} disabled={!changed} onClick={save}>Save</button><button className={primaryBtn} disabled={!entries.length} onClick={submit}>Send for approval</button></>}
          {!own && plan && plan.status !== 'DRAFT' && <button className={plainBtn} onClick={() => run(() => apiJson(`/api/field/plans/${plan.id}/reopen`, { method: 'POST' }), 'The plan can be changed again.')}>Open for changes</button>}</div>
      </div>
      {plan?.status === 'REJECTED' && <Notice notice={{ ok: false, text: `Sent back: ${plan.decisionNote}` }} />}
      <p className="text-sm text-[#475569]">{visits.length} visits on {new Set(visits.map((e) => e.day)).size} days{stored && !changed && visits.length > 0 && `, ${visits.filter((e) => Number(e.visited)).length} done`}{changed && <strong className="text-amber-700">. Changes are not saved yet.</strong>}</p>

      <div className={view === 'month' ? 'grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3' : 'grid gap-3'}>
        {days.map((d) => (
          <section key={d} aria-label={dayName(d)} className={`bg-white border rounded-xl p-3 text-sm min-h-28 ${d === isoDay() ? 'border-secondary' : 'border-[#E2E8F0]'}`}>
            <h3 className="font-bold text-xs mb-2 flex justify-between"><button type="button" onClick={() => { setDay(d); setView('day'); }}>{dayName(d)}</button>{editable && view === 'month' && <button type="button" className="text-secondary" aria-label={`Plan ${dayName(d)}`} onClick={() => { setDay(d); setView('day'); }}>Plan</button>}</h3>
            <ul className="space-y-1.5">{entries.filter((e) => e.day === d).map((e) => (
              <li key={e.key} className="flex justify-between gap-2"><span className={Number(e.visited) ? 'text-green-700' : ''}>{e.activity === 'VISIT' ? nameOf(e) || 'Removed' : `${words(e.activity)} ${e.note || ''}`}{Number(e.visited) ? ' (done)' : ''}</span>
                {editable && <button type="button" aria-label={`Remove ${nameOf(e) || e.activity} on ${d}`} className="text-red-600" onClick={() => setChanged(entries.filter((x) => x.key !== e.key))}>×</button>}</li>
            ))}</ul>
          </section>
        ))}
      </div>

      {editable && view === 'day' && (
        <Card title={`Add to ${dayName(day)}`}>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="Doctor or customer"><Picker label="Doctor or customer" items={places} detail={(p) => p.detail} onPick={(p) => add([{ day, activity: 'VISIT', doctorId: p.doctorId, customerId: p.customerId, name: p.name }])} /></Field>
            <Field label="Whole beat"><select className={inputCls} value="" onChange={(e) => add(beats.find((b) => String(b.id) === e.target.value).stops.map((s) => ({ day, activity: 'VISIT', ...s })))}><option value="">Choose a beat...</option>{beats?.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.stops.length})</option>)}</select></Field>
            <Field label="Other activity"><select className={inputCls} value="" onChange={(e) => add([{ day, activity: e.target.value, doctorId: null, customerId: null, note: window.prompt('Note (optional)') || '' }])}><option value="">Choose...</option>{ACTIVITIES.map((a) => <option key={a} value={a}>{words(a)}</option>)}</select></Field>
          </div>
        </Card>
      )}

      {own && (
        <Card title="Beats (fixed rounds you walk again and again)">
          <ul className="text-sm space-y-2 mb-4">{beats?.map((b) => <li key={b.id}><strong className="mr-3">{b.name}</strong><span className="text-[#64748B] mr-3">{b.stops.map(nameOf).filter(Boolean).join(', ')}</span><LinkButton onClick={() => setBeat({ ...b, stops: b.stops.map((s) => ({ ...s, name: nameOf(s) })) })}>Edit</LinkButton><LinkButton red onClick={() => window.confirm(`Delete ${b.name}?`) && run(async () => { await apiJson(`/api/field/beats/${b.id}`, { method: 'DELETE' }); await reloadBeats(); }, 'Beat deleted.')}>Delete</LinkButton></li>)}</ul>
          {!beat ? <button className={plainBtn} onClick={() => setBeat({ name: '', stops: [] })}>New beat</button> : (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4"><Field label="Name of the beat"><input className={inputCls} maxLength={100} value={beat.name} onChange={(e) => setBeat({ ...beat, name: e.target.value })} /></Field>
                <Field label="Add a stop"><Picker label="Add a stop" items={places.filter((p) => !beat.stops.some((s) => s.doctorId === p.doctorId && s.customerId === p.customerId))} detail={(p) => p.detail} onPick={(p) => setBeat({ ...beat, stops: [...beat.stops, p] })} /></Field></div>
              <ol className="text-sm list-decimal pl-5">{beat.stops.map((s, i) => <li key={`${s.doctorId}-${s.customerId}`}>{s.name || 'Removed'} <button type="button" className="text-red-600 ml-2" onClick={() => setBeat({ ...beat, stops: beat.stops.filter((_, n) => n !== i) })}>Remove</button></li>)}</ol>
              <div className="flex gap-3"><button className={primaryBtn} disabled={!beat.name || !beat.stops.length} onClick={saveBeat}>Save beat</button><button className={plainBtn} onClick={() => setBeat(null)}>Close</button></div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
