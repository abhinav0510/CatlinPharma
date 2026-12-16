"use client";

import { useState } from 'react';
import { apiJson } from '../../../utils/api';
import { isoDay } from '../../../utils/billing';
import { ROLES, hasRole, rolesOf } from '../../../components/admin/roles';
import { AutoForm, LinkButton, Tabs, options, useAction, useApi } from '../../../components/admin/kit';
import { Card, Field, Notice, Table, inputCls } from '../../../components/admin/ui';

const METRICS = { SALES: 'Sales before tax', DOCTOR_VISITS: 'Doctor visits', CHEMIST_VISITS: 'Chemist visits', DAILY_VISITS: 'Visits per day' };

const Targets = ({ staff, me }) => {
  const [month, setMonth] = useState(isoDay().slice(0, 7));
  const [targets, reload] = useApi(`/api/org/targets?month=${month}`);
  const { notice, run } = useAction(reload);
  const people = staff.filter((s) => s.isActive && s.id !== me.id && (s.role === 'ROLE_MR' || s.role === 'ROLE_MANAGER' || s.extraRoles?.includes('ROLE_MR')));
  const save = (userId, metric, old) => (e) => {
    const value = Number(e.target.value) || 0;
    if (value !== Number(old || 0)) run(() => apiJson('/api/org/targets', { method: 'POST', body: { userId, month, metric, value } }), 'Target saved.');
  };
  return (
    <Card title="Monthly targets">
      <Notice notice={notice} />
      <div className="max-w-48 my-4"><Field label="Month"><input type="month" className={inputCls} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></Field></div>
      <Table empty="No field staff yet." rows={targets && people} head={['Name', ...Object.values(METRICS)]} row={(p) => [<strong key="n">{p.name}</strong>, ...Object.keys(METRICS).map((m) => {
        const t = targets.find((x) => x.userId === p.id && x.metric === m);
        return <input key={`${month}-${m}-${t?.value}`} type="number" min="0" aria-label={`${METRICS[m]} of ${p.name}`} defaultValue={t ? Number(t.value) : ''} onBlur={save(p.id, m, t?.value)} className={`${inputCls} !w-32`} />;
      })]} />
      <p className="text-xs text-[#64748B] mt-4">Saved when you leave a field. Empty or 0 removes the target.</p>
    </Card>
  );
};

export default function Organisation() {
  const [org, reload, error] = useApi('/api/org');
  const [me] = useApi('/api/account');
  const { notice, run } = useAction(reload);
  const [tab, setTab] = useState('team');
  const [person, setPerson] = useState(null);
  const [unit, setUnit] = useState(null);
  if (!org || !me) return error ? <Notice notice={{ ok: false, text: error }} /> : <p className="text-sm text-[#64748B]">Loading...</p>;
  const admin = hasRole(me, 'SA');
  const name = (list, id) => list.find((x) => x.id === id)?.name || '-';
  const bosses = org.staff.filter((s) => s.id !== person?.id && hasRole({ role: s.role, extraRoles: s.extraRoles?.split(',').filter(Boolean) }, 'SAM'));
  const branch = (parentId) => org.units.filter((u) => u.parentId === parentId);
  const Tree = (parentId) => (
    <ul className="pl-5 border-l border-[#E2E8F0] space-y-2">{branch(parentId).map((u) => (
      <li key={u.id}><span className="text-sm"><strong>{u.name}</strong> <span className="text-[#64748B]">{u.level}</span> {admin && <span className="ml-3"><LinkButton onClick={() => setUnit(u)}>Edit</LinkButton><LinkButton red onClick={() => window.confirm(`Delete ${u.name}?`) && run(() => apiJson(`/api/org/units/${u.id}`, { method: 'DELETE' }).catch((e) => { throw new Error(e.message.includes('conflicts') ? `${u.name} is still used by staff, customers, sales or a unit below.` : e.message); }), 'Deleted.')}>Delete</LinkButton></span>}</span>{branch(u.id).length > 0 && Tree(u.id)}</li>
    ))}</ul>
  );
  return (
    <div className="space-y-6">
      <Notice notice={notice} />
      <Tabs tabs={{ team: 'People', areas: 'Areas and divisions', targets: 'Targets' }} value={tab} onChange={setTab} />
      {tab === 'team' && (
        <>
          {person && <Card title={person.name}><AutoForm key={person.id} initial={person} onCancel={() => setPerson(null)} onSave={async (v) => { const ok = await run(() => apiJson(`/api/org/staff/${person.id}`, { method: 'PUT', body: v }), `${person.name} saved.`); if (ok) setPerson(null); return ok; }} fields={[
            { name: 'managerId', label: 'Reports to', options: options(bosses), id: true }, { name: 'unitId', label: 'Area or territory', options: org.units.map((u) => [u.id, `${u.name} (${u.level})`]), id: true }, { name: 'divisionId', label: 'Division', options: options(org.divisions), id: true },
            { name: 'employeeCode', label: 'Employee number', maxLength: 50 }, { name: 'designation', label: 'Designation', maxLength: 100 }, { name: 'phone', label: 'Phone', maxLength: 30 }, { name: 'joinedOn', label: 'Joined on', type: 'date' }]} /></Card>}
          <Card title="People">
            <p className="text-sm text-[#64748B] mb-4">Accounts are created under Team &amp; password. Here you say who reports to whom: a manager sees and approves the work of everyone below. Representatives see the doctors and customers that are assigned to them or lie in their territory.</p>
            <Table empty="No accounts." rows={org.staff} head={['Name', 'Role', 'Number', 'Designation', 'Reports to', 'Area', 'Division', '']} row={(s) => [<span key="n"><strong>{s.name}</strong>{!s.isActive && ' (switched off)'}</span>, rolesOf({ role: s.role, extraRoles: s.extraRoles?.split(',').filter(Boolean) }).map((r) => ROLES[r].label).join(', '), s.employeeCode || '-', s.designation || '-', name(org.staff, s.managerId), name(org.units, s.unitId), name(org.divisions, s.divisionId), admin ? <LinkButton key="e" onClick={() => setPerson(s)}>Edit</LinkButton> : '']} />
          </Card>
        </>
      )}
      {tab === 'areas' && (
        <>
          <Card title="Sales areas">
            {org.units.length === 0 && <p className="text-sm text-[#64748B]">No areas yet. Start with the largest level.</p>}{Tree(null)}
            {admin && <div className="mt-6"><h3 className="font-bold text-sm mb-3">{unit ? `Edit ${unit.name}` : 'Add an area'}</h3><AutoForm key={unit?.id || 'new'} initial={unit || {}} submit={unit ? 'Save' : 'Add'} onCancel={unit ? () => setUnit(null) : undefined} onSave={async (v) => { const ok = await run(() => apiJson('/api/org/units', { method: 'POST', body: { ...v, id: unit?.id } }), `${v.name} saved.`); if (ok) setUnit(null); return ok; }} fields={[{ name: 'level', label: 'Level', options: org.levels.map((l) => [l, l]), required: true }, { name: 'name', label: 'Name', required: true, maxLength: 100 }, { name: 'parentId', label: 'Belongs to', options: org.units.filter((u) => u.id !== unit?.id).map((u) => [u.id, `${u.name} (${u.level})`]), id: true }]} /><p className="text-xs text-[#64748B] mt-3">The names of the levels are a setting (Settings &gt; Business and design).</p></div>}
          </Card>
          <Card title="Divisions">
            <ul className="text-sm space-y-2 mb-4">{org.divisions.map((d) => <li key={d.id}><strong className="mr-4">{d.name}</strong>{admin && <LinkButton red onClick={() => window.confirm(`Delete ${d.name}?`) && run(() => apiJson(`/api/org/divisions/${d.id}`, { method: 'DELETE' }), 'Deleted.')}>Delete</LinkButton>}</li>)}</ul>
            {admin && <AutoForm submit="Add division" onSave={(v) => run(() => apiJson('/api/org/divisions', { method: 'POST', body: v }), 'Division added.')} fields={[{ name: 'name', label: 'Name, e.g. Cardiology', required: true, maxLength: 100 }]} />}
          </Card>
        </>
      )}
      {tab === 'targets' && <Targets staff={org.staff} me={me} />}
    </div>
  );
}
