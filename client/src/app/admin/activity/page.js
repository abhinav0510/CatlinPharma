"use client";

import { useEffect, useState } from 'react';
import { apiJson } from '../../../utils/api';
import { Card, Notice, Table, plainBtn } from '../../../components/admin/ui';

const VERBS = { POST: 'Added or sent', PUT: 'Changed', DELETE: 'Deleted' };
const describe = ({ method, path }) => {
  if (path === '/api/auth/login') return method === 'FAILED' ? <span className="text-red-600 font-semibold">Sign-in failed</span> : 'Signed in';
  if (path === '/api/account/password') return 'Changed own password';
  if (path === '/api/settings') return 'Changed settings';
  return `${VERBS[method] || method}: ${path.replace(/^\/api\/(admin\/)?/, '').replace(/\//g, ' ')}`;
};

export default function Activity() {
  const [entries, setEntries] = useState(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');

  const load = (before) => apiJson(`/api/activity${before ? `?before=${before}` : ''}`)
    .then((page) => { setEntries((old) => (before ? [...old, ...page] : page)); setMore(page.length === 200); })
    .catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  if (error) return <Notice notice={{ ok: false, text: error }} />;
  return (
    <Card title="Who did what">
      <Table empty="Nothing recorded yet." rows={entries} head={['Time', 'Account', 'Action', 'Address']} row={(e) => [new Date(e.createdAt).toLocaleString('en-IN'), e.userEmail, describe(e), e.ip]} />
      {more && <button className={`${plainBtn} mt-4`} onClick={() => load(entries.at(-1).id)}>Show older entries</button>}
    </Card>
  );
}
