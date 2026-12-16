"use client";

import { useCallback, useEffect, useState } from 'react';
import { apiJson } from '../../../utils/api';
import { CUSTOMER_TYPES, daysFromNow, isoDay, showDate } from '../../../utils/billing';
import { dropItem, enqueue, flush, load, moment, queue, replaceItem, store } from '../../../utils/fieldQueue';
import { Badge, LinkButton, Picker, Warnings, words } from '../../../components/admin/kit';
import { Card, Field, Notice, inputCls, plainBtn, primaryBtn } from '../../../components/admin/ui';
import VisitForm from './VisitForm';

const time = (value) => new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
const bigBtn = `${primaryBtn} w-full sm:w-auto !py-3.5`;

/** The phone screen of a representative. Works without a connection: see utils/fieldQueue.js and public/sw.js. */
export default function MyDay() {
  const [data, setData] = useState(null);
  const [waiting, setWaiting] = useState([]);
  const [open, setOpen] = useState(null); // the visit that is going on
  const [busy, setBusy] = useState('');
  const [offline, setOffline] = useState(false);
  const [notice, setNotice] = useState(null);

  const refresh = useCallback(async () => {
    await flush();
    setWaiting(queue());
    try {
      const fresh = await apiJson('/api/field/today');
      store('data', fresh);
      setData(fresh);
      setOffline(false);
    } catch (e) {
      const old = load('data');
      setData(old || { failed: e.message });
      setOffline(!navigator.onLine || e.message.startsWith('Could not reach'));
    }
  }, []);

  useEffect(() => {
    navigator.serviceWorker?.register('/sw.js', { scope: '/admin/field' }).catch(() => {});
    Promise.resolve().then(() => { setOpen(load('open')); refresh(); });
    const retry = setInterval(() => { if (queue().some((i) => !i.error)) refresh(); }, 30_000);
    window.addEventListener('online', refresh);
    return () => { clearInterval(retry); window.removeEventListener('online', refresh); };
  }, [refresh]);

  if (!data) return <p className="text-sm text-[#64748B]">Loading...</p>;
  if (data.failed) return <Notice notice={{ ok: false, text: offline ? 'No connection. Open this page once with internet, then it also works without.' : data.failed }} />;

  const today = isoDay();
  const current = data.day === today; // a stored copy of yesterday must not look like today
  const queued = (path) => waiting.find((i) => i.path === path && !i.error && isoDay(new Date(i.body.at)) === today);
  const started = (current && data.attendance?.startAt) || queued('/api/field/day/start')?.body.at;
  const ended = (current && data.attendance?.endAt) || queued('/api/field/day/end')?.body.at;
  const reported = current && data.report && data.report.status !== 'REJECTED';
  const places = [
    ...data.doctors.map((d) => ({ ...d, key: `d${d.id}`, kind: 'doctor', detail: [d.speciality, d.grade && `class ${d.grade}`, d.city].filter(Boolean).join(', ') })),
    ...data.customers.map((c) => ({ ...c, key: `c${c.id}`, kind: 'customer', detail: [CUSTOMER_TYPES[c.type], c.city].filter(Boolean).join(', ') })),
  ];
  const placeOf = (x) => places.find((p) => (x.doctorId ? p.key === `d${x.doctorId}` : p.key === `c${x.customerId}`));
  const unsent = waiting.filter((i) => i.path === '/api/field/visits' && i.body.checkOut && isoDay(new Date(i.body.checkIn.at)) === today);
  const visits = [...unsent.map((i) => ({ id: i.id, name: i.label, checkInAt: i.body.checkIn.at, outcome: i.body.outcome, waits: !i.error, key: i.body.doctorId ? `d${i.body.doctorId}` : `c${i.body.customerId}` })),
    ...(current ? data.visits : []).filter((v) => v.checkOutAt).map((v) => ({ ...v, key: v.doctorId ? `d${v.doctorId}` : `c${v.customerId}` }))];
  const done = new Set(visits.map((v) => v.key));
  const plan = current ? data.plan : [];

  const send = async (path, body, label) => {
    enqueue({ path, body, label });
    await refresh();
  };
  const withPlace = (name, action) => async () => {
    setBusy(name);
    setNotice(null);
    await action(await moment());
    setBusy('');
  };
  const checkIn = (place) => withPlace(place.key, async (checkIn) => {
    const visit = { clientId: crypto.randomUUID(), [place.kind === 'doctor' ? 'doctorId' : 'customerId']: place.id, checkIn };
    store('open', { visit, place });
    setOpen({ visit, place });
    await send('/api/field/visits', visit, `Check-in at ${place.name}`);
  })();
  const checkOut = async (result) => {
    const at = await moment();
    store('open', null);
    setOpen(null);
    await send('/api/field/visits', { ...open.visit, ...result, checkOut: at }, open.place.name);
    const refused = queue().find((i) => i.error);
    setNotice(refused ? { ok: false, text: 'Not accepted, see "Needs your decision".' } : { ok: true, text: `Visit to ${open.place.name} saved.` });
  };
  const abandon = () => {
    if (!window.confirm('Discard this visit? The check-in stays visible to your manager if it was already sent.')) return;
    store('open', null);
    setOpen(null);
  };
  const decide = (change) => { change(); refresh(); };
  const refused = waiting.filter((i) => i.error);
  const pending = waiting.length - refused.length;
  // A check-in the server knows but this phone does not: started on another device
  const elsewhere = current && !open && data.visits.find((v) => !v.checkOutAt && !waiting.some((i) => i.body.clientId === v.clientId));

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <Notice notice={notice} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <h1 className="text-lg font-bold">{showDate(today)}</h1>
        <span className={offline || pending ? 'text-amber-700 font-semibold' : 'text-green-700'}>{offline ? 'No connection. ' : ''}{pending ? `${pending} not sent yet` : offline ? 'Nothing is waiting' : 'Everything is sent'} {(offline || pending > 0) && <LinkButton onClick={refresh}>Try again</LinkButton>}</span>
      </div>

      {refused.length > 0 && (
        <Card title="Needs your decision">
          <ul className="space-y-3 text-sm">{refused.map((i) => (
            <li key={i.id}><p><strong>{i.label}</strong>: <span className="text-red-600">{i.error}</span></p>
              <LinkButton onClick={() => decide(() => replaceItem(i.id, {}))}>Send again</LinkButton>
              {i.body.samples?.length > 0 && <LinkButton onClick={() => decide(() => replaceItem(i.id, { body: { ...i.body, samples: [], notes: `${i.body.notes || ''} [Samples not accepted: ${i.error}]`.trim() } }))}>Send without samples</LinkButton>}
              <LinkButton red onClick={() => window.confirm('Delete this entry for good?') && decide(() => dropItem(i.id))}>Delete</LinkButton></li>
          ))}</ul>
        </Card>
      )}

      {open ? <VisitForm key={open.visit.clientId} place={open.place} visit={open.visit} data={data} onDone={checkOut} onAbandon={abandon} /> : (
        <Card>
          {!started && <div className="space-y-3"><p className="text-sm text-[#475569]">Your location is recorded when you start and end the day and at each visit, not in between.</p><button className={bigBtn} disabled={busy} onClick={withPlace('start', (m) => send('/api/field/day/start', m, 'Start of the day'))}>{busy === 'start' ? 'Finding your location...' : 'Start the day'}</button></div>}
          {started && !ended && <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm">Started at <strong>{time(started)}</strong></p><button className={plainBtn} disabled={busy} onClick={withPlace('end', (m) => send('/api/field/day/end', m, 'End of the day'))}>{busy === 'end' ? 'Finding your location...' : 'End the day'}</button></div>}
          {ended && <p className="text-sm">Day from <strong>{time(started)}</strong> to <strong>{time(ended)}</strong></p>}
        </Card>
      )}

      {elsewhere && <Notice notice={{ ok: false, text: `A visit to ${elsewhere.name} was started on another device and is still open. Finish it there.` }} />}

      {started && !open && !reported && (
        <Card title="Today's visits">
          {plan.length === 0 && <p className="text-sm text-[#64748B] mb-4">Nothing is planned for today.</p>}
          <ul className="divide-y divide-[#E2E8F0] mb-4">{plan.map((e) => {
            const place = placeOf(e);
            if (e.activity !== 'VISIT') return <li key={e.id} className="py-3 text-sm">{words(e.activity)} {e.note}</li>;
            if (!place) return null;
            return (
              <li key={e.id} className="py-3 flex items-center justify-between gap-3">
                <span className="text-sm min-w-0"><strong className="block">{place.name}</strong><span className="text-[#64748B]">{place.detail}</span></span>
                {done.has(place.key) ? <Badge value="APPROVED" label="Visited" /> : <button className={primaryBtn} disabled={busy} onClick={() => checkIn(place)}>{busy === place.key ? 'Locating...' : 'Check in'}</button>}
              </li>
            );
          })}</ul>
          <Field label="Visit somebody else"><Picker label="Visit somebody else" items={places.filter((p) => !done.has(p.key))} detail={(p) => p.detail} placeholder="Type a name or town, then choose to check in" onPick={checkIn} /></Field>
        </Card>
      )}

      {visits.length > 0 && (
        <Card title={`Done today (${visits.length})`}>
          <ul className="divide-y divide-[#E2E8F0] text-sm">{visits.map((v) => <li key={v.id} className="py-2.5 flex flex-wrap justify-between gap-2"><span><strong>{v.name}</strong> {time(v.checkInAt)} <span className="text-[#64748B]">{words(v.outcome)}</span> <Warnings flags={v.flags} /></span>{v.waits && <span className="text-amber-700">Not sent yet</span>}</li>)}</ul>
        </Card>
      )}

      {data.followUps.length > 0 && (
        <Card title="Follow-ups due">
          <ul className="divide-y divide-[#E2E8F0] text-sm">{data.followUps.map((f) => (
            <li key={f.id} className="py-3"><p><strong>{f.name}</strong>: {f.note}{f.followUpOn < today && <span className="text-red-600"> (since {showDate(f.followUpOn)})</span>}</p>
              {f.phone && <a className="text-secondary font-semibold mr-4" href={`tel:${f.phone}`}>Call</a>}<LinkButton onClick={() => apiJson(`/api/crm/follow-ups/${f.id}/done`, { method: 'POST' }).then(refresh, (e) => setNotice({ ok: false, text: e.message }))}>Done</LinkButton></li>
          ))}</ul>
        </Card>
      )}

      {data.openDays.map((d) => (
        <Card key={d.id} title={`Day report ${showDate(d.day)}`}>
          {d.status === 'REJECTED' && <p className="text-sm text-red-600 mb-3">Sent back by your manager: {d.decisionNote}</p>}
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); send('/api/field/report', { day: d.day, summary: new FormData(e.currentTarget).get('summary') }, `Report ${showDate(d.day)}`); }}>
            <Field label={`Summary of the day (${d.day === today ? visits.length : d.visits} visits)`}><textarea name="summary" rows={2} maxLength={2000} className={inputCls} /></Field>
            <button className={bigBtn} disabled={busy || (d.day === today && Boolean(open)) || waiting.some((i) => i.path === '/api/field/report' && i.body.day === d.day)}>Send report</button>
            <p className="text-xs text-[#64748B]">After sending, no more visits can be added to this day.</p>
          </form>
        </Card>
      ))}
      {reported && <p className="text-sm text-[#475569]">Today&apos;s report: <Badge value={data.report.status} /></p>}
      <p className="text-xs text-[#64748B]">Work can be sent up to 3 days later (until {showDate(daysFromNow(3))} for today).</p>
    </div>
  );
}
