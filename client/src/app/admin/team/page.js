"use client";

import { useCallback, useEffect, useState } from 'react';
import { apiJson } from '../../../utils/api';
import { ROLES, managedBy } from '../../../components/admin/roles';
import { Card, Field, Notice, inputCls, primaryBtn } from '../../../components/admin/ui';

const EMPTY = { name: '', email: '', password: '', role: 'ROLE_EDITOR', temporaryPassword: true };

export default function AdminTeam() {
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [notice, setNotice] = useState(null);
  const managed = me?.passwordTemporary ? [] : managedBy(me?.role);
  const isAdmin = managed.length > 0;

  const run = async (action, success) => {
    try {
      await action();
      if (success) setNotice({ ok: true, text: success });
    } catch (e) {
      setNotice({ ok: false, text: e.message });
    }
  };
  const loadUsers = useCallback(() => apiJson('/api/users').then(setUsers), []);

  useEffect(() => {
    apiJson('/api/account')
      .then((account) => {
        setMe(account);
        return managedBy(account.role).length && !account.passwordTemporary ? loadUsers() : null;
      })
      .catch((e) => setNotice({ ok: false, text: e.message }));
  }, [loadUsers]);

  const changePassword = (e) => {
    e.preventDefault();
    const target = e.currentTarget;
    const data = new FormData(target);
    run(async () => {
      if (data.get('next') !== data.get('repeat')) throw new Error('The two new passwords are different.');
      const result = await apiJson('/api/account/password', { method: 'PUT', body: { currentPassword: data.get('current'), newPassword: data.get('next') } });
      localStorage.setItem('token', result.accessToken);
      target.reset();
      if (me.passwordTemporary) window.location.assign('/admin');
    }, 'Password changed. Other devices have been signed out.');
  };

  const addUser = (e) => {
    e.preventDefault();
    run(async () => {
      await apiJson('/api/users', { method: 'POST', body: form });
      setForm(EMPTY);
      await loadUsers();
    }, `Account created for ${form.email}.`);
  };

  const resetPassword = (user) => {
    const password = window.prompt(`New password for ${user.email} (at least 10 characters). The person must replace it at the next sign-in:`);
    if (password) run(() => apiJson(`/api/users/${user.id}`, { method: 'PUT', body: { password, temporaryPassword: true } }), `Password reset for ${user.email}.`);
  };

  const changeRole = (user, role) => run(async () => {
    await apiJson(`/api/users/${user.id}`, { method: 'PUT', body: { role } });
    await loadUsers();
  }, `Role updated for ${user.email}.`);

  const change = (user, body, text) => run(async () => {
    await apiJson(`/api/users/${user.id}`, { method: 'PUT', body });
    await loadUsers();
  }, text);
  const toggleRole = (user, role) => change(user, { extraRoles: user.extraRoles.includes(role) ? user.extraRoles.filter((r) => r !== role) : [...user.extraRoles, role] }, `Additional roles of ${user.name} updated.`);

  const remove = (user) => {
    if (!window.confirm(`Delete the account of ${user.email}?`)) return;
    run(async () => {
      await apiJson(`/api/users/${user.id}`, { method: 'DELETE' });
      await loadUsers();
    }, `${user.email} deleted.`);
  };

  return (
    <div className="space-y-6">
      <Notice notice={notice} />
      {me?.passwordTemporary && <p role="status" className="p-4 rounded-xl border text-sm bg-amber-50 border-amber-200 text-amber-800">Your password was chosen by an administrator. Choose your own now; after that everything else opens.</p>}
      <Card title="Change my password">
        <form onSubmit={changePassword} className="grid sm:grid-cols-3 gap-4 items-end">
          <Field label="Current password"><input name="current" type="password" required autoComplete="current-password" className={inputCls} /></Field>
          <Field label="New password (10+ characters)"><input name="next" type="password" required minLength={10} autoComplete="new-password" className={inputCls} /></Field>
          <Field label="Repeat new password"><input name="repeat" type="password" required autoComplete="new-password" className={inputCls} /></Field>
          <div><button className={primaryBtn}>Change password</button></div>
        </form>
      </Card>

      {isAdmin && (
        <>
          <Card title="Add a team member">
            <form onSubmit={addUser} className="space-y-4">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Field label="Name"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
                <Field label="E-mail"><input required type="email" autoComplete="off" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
                <Field label="First password (10+ characters)"><input required minLength={10} type="password" autoComplete="new-password" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
                <Field label="Role">
                  <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    {managed.map((r) => <option key={r} value={r}>{ROLES[r].label}</option>)}
                  </select>
                </Field>
              </div>
              <ul className="text-xs text-[#64748B] space-y-1">{managed.map((r) => <li key={r}><strong>{ROLES[r].label}:</strong> {ROLES[r].help}</li>)}</ul>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.temporaryPassword} onChange={(e) => setForm({ ...form, temporaryPassword: e.target.checked })} /> The person must choose an own password at the first sign-in</label>
              <button className={primaryBtn}>Create account</button>
            </form>
          </Card>
          <Card title="Team">
            <ul className="divide-y divide-[#E2E8F0]">
              {users.map((u) => (
                <li key={u.id} className="py-3 flex flex-wrap items-center gap-4 text-sm">
                  <div className="grow min-w-48"><p className="font-semibold text-[#0F172A]">{u.name}{!u.active && <span className="text-red-600 font-normal"> (switched off)</span>}</p><p className="text-[#64748B]">{u.email}</p></div>
                  {!managed.includes(u.role) ? <span className="text-[#64748B]">{ROLES[u.role].label}{u.email === me.email && ' (you)'}</span> : (
                    <>
                      <select aria-label={`Role of ${u.name}`} className={`${inputCls} !w-auto`} value={u.role} onChange={(e) => changeRole(u, e.target.value)}>
                        {managed.map((r) => <option key={r} value={r}>{ROLES[r].label}</option>)}
                      </select>
                      <button onClick={() => resetPassword(u)} className="text-secondary font-semibold">Reset password</button>
                      <button onClick={() => change(u, { active: !u.active }, `${u.name} can ${u.active ? 'no longer' : 'now'} sign in.`)} className="text-secondary font-semibold">{u.active ? 'Switch off' : 'Switch on'}</button>
                      <button onClick={() => remove(u)} className="text-red-600 font-semibold">Delete</button>
                      <details className="w-full text-xs text-[#475569]"><summary className="cursor-pointer">Additional roles{u.extraRoles.length > 0 && `: ${u.extraRoles.map((r) => ROLES[r].label).join(', ')}`}</summary>
                        <div className="flex flex-wrap gap-4 pt-2">{managed.filter((r) => r !== u.role).map((r) => <label key={r} className="flex items-center gap-1.5"><input type="checkbox" checked={u.extraRoles.includes(r)} onChange={() => toggleRole(u, r)} /> {ROLES[r].label}</label>)}</div></details>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
