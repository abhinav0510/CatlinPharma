// Speed of the screens with the data of load-data.sql, first one by one, then with many people at once. Reads only.
// usage: node load-check.mjs <server url> <super admin e-mail> <password>
const [, , BASE, EMAIL, PASSWORD] = process.argv;
const LIMIT = 2000, LIMIT_YEAR = 8000; // milliseconds per request; figures over a whole year may take longer
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };
const login = async (email) => {
  const r = await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) });
  if (!r.ok) throw Error(`Could not sign in as ${email}: ${r.status}`);
  return (await r.json()).accessToken;
};
const get = async (token, path) => {
  const start = performance.now();
  const r = await fetch(BASE + path, { headers: { Authorization: `Bearer ${token}` } });
  const size = (await r.arrayBuffer()).byteLength;
  return { ms: performance.now() - start, status: r.status, size };
};
const month = `from=${day(-30)}&to=${day(0)}`, year = `from=${day(-364)}&to=${day(0)}`;
const office = [`/api/analytics?${month}`, `/api/analytics?${year}`, `/api/invoices?${month}`, `/api/invoices?${year}&q=Customer%2049`, '/api/customers', '/api/doctors', '/api/doctors?q=load%20199', '/api/doctors?page=300',
  `/api/orders?${month}`, '/api/crm/receivables', '/api/crm/customers/1020', '/api/crm/doctors/1020', '/api/stock/products', '/api/stock/batches', `/api/stock/movements?${month}`, `/api/stock/movements?${year}&q=LOAD-777`, `/api/reports/sales?${year}`, `/api/reports/prescription-register?${month}`,
  '/api/reports/stock-value', `/api/field/visits?${month}`, `/api/field/team?day=${day(0)}`, `/api/field/attendance?${month}`, '/api/approvals', '/api/dashboard/stats', '/api/activity', `/api/distributors?${year}`, '/api/catalogue', '/api/claims?' + month, '/api/notifications'];
const people = ['/api/field/today', `/api/field/visits?${month}`, '/api/customers', '/api/doctors', `/api/orders?${month}`, `/api/analytics?${month}`, '/api/notifications', '/api/catalogue'];

const boss = await login(EMAIL), manager = await login('load0@qa.test'), rep = await login('load5@qa.test');
let bad = 0;
for (const [who, token, paths] of [['admin', boss, office], ['manager', manager, people], ['rep', rep, people]]) {
  for (const path of paths) {
    await get(token, path);
    const r = await get(token, path), wrong = r.status !== 200 || r.ms > (path.includes(year) ? LIMIT_YEAR : LIMIT);
    if (wrong) bad++;
    console.log(`${wrong ? 'SLOW/BAD' : 'ok      '} ${who.padEnd(8)}${String(Math.round(r.ms)).padStart(6)} ms ${String(Math.round(r.size / 1024)).padStart(6)} KB ${r.status} ${path}`);
  }
}

// 50 representatives open their day, the customer list and the doctors again and again for 20 seconds
const tokens = []; for (let i = 5; i < 55; i++) tokens.push(await login(`load${i}@qa.test`));
const times = []; let errors = 0; const end = Date.now() + 20000;
await Promise.all(tokens.map(async (token, i) => {
  for (let n = i; Date.now() < end; n++) {
    const r = await get(token, people[n % 8 === 5 ? 0 : n % 8]);
    times.push(r.ms); if (r.status !== 200) errors++;
  }
}));
times.sort((a, b) => a - b);
console.log(`\n50 people at once: ${times.length} requests in 20 s, half under ${Math.round(times[times.length >> 1])} ms, 95% under ${Math.round(times[Math.floor(times.length * 0.95)])} ms, slowest ${Math.round(times.at(-1))} ms, errors ${errors}`);
if (errors || times[Math.floor(times.length * 0.95)] > LIMIT) bad++;
console.log(bad ? `${bad} PROBLEM(S)` : 'ALL WITHIN THE LIMIT');
process.exitCode = bad ? 1 : 0;
