// Checks the CRM, field force, promotion, order and analytics features. WRITES TEST DATA: scratch database only, never production.
// usage: node crm-check.mjs <server url> <super admin email> <password>      (an empty database with one super admin)
import http from 'node:http';
import { createHmac, randomUUID } from 'node:crypto';

const [, , BASE, EMAIL, PASSWORD] = process.argv;
let pass = 0, fail = 0;
const call = async (token, method, path, body) => {
  const form = body instanceof FormData;
  const r = await fetch(BASE + path, { method, headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(!form && body !== undefined && { 'Content-Type': 'application/json' }), 'X-Real-IP': '10.1.1.1' }, body: form ? body : body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { s: r.status, b: data, h: r.headers };
};
const t = async (name, fn) => {
  let problem;
  try { problem = await fn(); } catch (e) { problem = e.stack; }
  if (problem === true) pass++; else { fail++; console.log(`FAIL | ${name} -> ${JSON.stringify(problem)?.slice(0, 600)}`); }
};
/** every [response, status] pair must match; then the optional condition */
const ok = (pairs, condition = true, info) => {
  const bad = pairs.find(([r, s]) => r.s !== s);
  return bad ? { got: bad[0].s, wanted: bad[1], body: bad[0].b } : condition || { condition: 'not met', info };
};
const login = async (email, password) => (await call(null, 'POST', '/api/auth/login', { email, password })).b.accessToken;
const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return local(d); };
const today = day(0), month = today.slice(0, 7), range = `from=${day(-40)}&to=${day(1)}`;
const near = (a, b) => Math.abs(Number(a) - b) < 0.011;

const S = await login(EMAIL, PASSWORD);
if (!S) throw Error('Could not sign in');
const account = async (name, role, extraRoles) => {
  const email = `${name.toLowerCase()}@qa.test`;
  const r = await call(S, 'POST', '/api/users', { name, email, password: 'Staff#1234567', role, extraRoles });
  return { id: r.b.id, email, t: await login(email, 'Staff#1234567') };
};
await call(S, 'POST', '/api/settings', { site_name: 'QA Pharma', company_gstin: '07ABCDE1234F1Z5', crm_km_rate: '4', crm_discount_limit: '10' });
const admin = await account('Owner', 'ROLE_ADMIN'), boss = await account('Boss', 'ROLE_MANAGER'), other = await account('Otherboss', 'ROLE_MANAGER'), rep = await account('Rep', 'ROLE_MR'),
  rep2 = await account('Reptwo', 'ROLE_MR'), bill = await account('Bill', 'ROLE_BILLING'), qa = await account('Quality', 'ROLE_QUALITY'), ed = await account('Editor', 'ROLE_EDITOR');

// ---- organisation ----
let north, delhi, south;
await t('territory tree, wrong order of levels refused', async () => {
  const r = [];
  for (const u of [{ level: 'Zone', name: 'North' }, { level: 'Zone', name: 'South' }]) r.push([await call(S, 'POST', '/api/org/units', u), 200]);
  const units = (await call(S, 'GET', '/api/org')).b.units; north = units.find((u) => u.name === 'North').id; south = units.find((u) => u.name === 'South').id;
  r.push([await call(S, 'POST', '/api/org/units', { level: 'Territory', name: 'Delhi East', parentId: north }), 200]);
  delhi = (await call(S, 'GET', '/api/org')).b.units.find((u) => u.name === 'Delhi East').id;
  r.push([await call(S, 'POST', '/api/org/units', { level: 'Zone', name: 'Bad', parentId: delhi }), 400]);
  return ok(r);
});
await t('reporting line: manager role needed, no circles', async () => ok([
  [await call(S, 'POST', '/api/org/divisions', { name: 'Cardio' }), 200],
  [await call(S, 'PUT', `/api/org/staff/${boss.id}`, { unitId: north, designation: 'Area manager' }), 200],
  [await call(S, 'PUT', `/api/org/staff/${other.id}`, { unitId: south }), 200],
  [await call(S, 'PUT', `/api/org/staff/${rep.id}`, { managerId: boss.id, unitId: delhi, employeeCode: 'E1' }), 200],
  [await call(S, 'PUT', `/api/org/staff/${rep2.id}`, { managerId: other.id, unitId: south }), 200],
  [await call(S, 'PUT', `/api/org/staff/${rep2.id}`, { managerId: rep.id }), 400],
  [await call(S, 'PUT', `/api/org/staff/${boss.id}`, { managerId: boss.id }), 400],
]));
await t('targets: manager for the own team only', async () => ok([
  [await call(boss.t, 'POST', '/api/org/targets', { userId: rep.id, month, metric: 'SALES', value: 10000 }), 200],
  [await call(boss.t, 'POST', '/api/org/targets', { userId: rep.id, month, metric: 'DOCTOR_VISITS', value: 4 }), 200],
  [await call(boss.t, 'POST', '/api/org/targets', { userId: rep2.id, month, metric: 'SALES', value: 1 }), 400],
  [await call(rep.t, 'POST', '/api/org/targets', { userId: rep.id, month, metric: 'SALES', value: 1 }), 403],
]));
await t('staff list: representative sees only themselves', async () => { const r = await call(rep.t, 'GET', '/api/org'); return ok([[r, 200]], r.b.staff.length === 1, r.b.staff); });

// ---- permissions ----
await t('roles are kept apart', async () => ok([
  [await call(null, 'GET', '/api/doctors'), 401], [await call(ed.t, 'GET', '/api/doctors'), 403], [await call(ed.t, 'GET', '/api/customers'), 403], [await call(ed.t, 'GET', '/api/analytics?' + range), 403],
  [await call(bill.t, 'GET', '/api/doctors'), 403], [await call(bill.t, 'GET', '/api/field/today'), 403], [await call(rep.t, 'GET', '/api/approvals'), 403], [await call(rep.t, 'GET', '/api/stock/products'), 403],
  [await call(rep.t, 'GET', `/api/invoices?${range}`), 403], [await call(rep.t, 'GET', '/api/inquiries'), 403], [await call(rep.t, 'POST', '/api/products', {}), 403], [await call(rep.t, 'GET', '/api/users'), 403],
  [await call(boss.t, 'PUT', `/api/org/staff/${rep.id}`, {}), 403], [await call(boss.t, 'POST', '/api/import/doctors', []), 403], [await call(admin.t, 'GET', '/api/activity'), 403], [await call(rep.t, 'DELETE', '/api/customers/1'), 403],
  [await call(rep.t, 'POST', '/api/schemes', {}), 403], [await call(rep.t, 'POST', '/api/webhooks', {}), 403],
]));
await t('several roles on one account; promotion to admin refused', async () => {
  const two = await account('Two', 'ROLE_BILLING', ['ROLE_QUALITY']);
  return ok([[await call(two.t, 'GET', '/api/production'), 200], [await call(two.t, 'GET', '/api/stock/products'), 200], [await call(two.t, 'GET', '/api/doctors'), 403],
    [await call(admin.t, 'POST', '/api/users', { name: 'X', email: 'x@qa.test', password: 'Staff#1234567', role: 'ROLE_EDITOR', extraRoles: ['ROLE_ADMIN'] }), 409]]);
});
await t('switched off account loses access at once and can return', async () => {
  const a = await call(admin.t, 'PUT', `/api/users/${ed.id}`, { active: false }), b = await call(ed.t, 'GET', '/api/account'), c = await call(null, 'POST', '/api/auth/login', { email: ed.email, password: 'Staff#1234567' });
  const d = await call(admin.t, 'PUT', `/api/users/${ed.id}`, { active: true }), e = await call(ed.t, 'GET', '/api/account');
  return ok([[a, 200], [b, 401], [c, 401], [d, 200], [e, 200]]);
});

// ---- products ----
const category = (await call(S, 'GET', '/api/categories')).b[0].id;
const product = async (name, trade) => { const p = (await call(S, 'POST', '/api/products', { name, category: { id: category } })).b; const r = await call(S, 'PUT', `/api/stock/products/${p.id}`, { hsnCode: '3004', gstRate: 5, ...trade }); if (r.s !== 200) throw Error(JSON.stringify(r.b)); return p.id; };
const cardio = await product('Cardiol 50', { brand: 'Cardiol', genericName: 'Metoprolol', dosageForm: 'Tablet', strength: '50 mg', sku: 'CAR50', mrp: 105, ptr: 80, pts: 70, sampleAllowed: true, packs: [{ name: 'Box', units: 10 }, { name: 'Case', units: 200 }] });
const calm = await product('Calmzep', { mrp: 105, ptr: 80, pts: 70 });
const bare = await product('No price', {});
await t('product data, packs, duplicate SKU, price above MRP', async () => {
  const c = (await call(rep.t, 'GET', '/api/catalogue')).b.find((p) => p.id === cardio);
  return ok([[await call(S, 'PUT', `/api/stock/products/${calm}`, { sku: 'CAR50' }), 409], [await call(S, 'PUT', `/api/stock/products/${calm}`, { mrp: 100, ptr: 120 }), 400]], c.packs.length === 2 && c.genericName === 'Metoprolol' && !('purchasePrice' in c), c);
});
await t('trade data is not on the public website', async () => { const r = await call(null, 'GET', '/api/products'); return ok([[r, 200]], !/"pts"|"ptr"|sampleAllowed/.test(JSON.stringify(r.b))); });
await call(S, 'POST', '/api/stock/warehouses', { name: 'Mumbai depot' });
const depot = (await call(bill.t, 'GET', '/api/stock/warehouses')).b.find((w) => w.name === 'Mumbai depot').id;
const receive = (productId, batchNumber, quantity, expiryDate, extra) => call(bill.t, 'POST', '/api/stock/batches', { productId, batchNumber, quantity, expiryDate, mrp: 105, purchasePrice: 40, tradePrice: 80, stockistPrice: 70, supplier: 'X', ...extra });
const late = (await receive(cardio, 'LATE', 500, day(700))).b.id, soon = (await receive(cardio, 'SOON', 60, day(120))).b.id;
const batches = async () => (await call(bill.t, 'GET', '/api/stock/batches')).b;
await t('transfer between warehouses keeps the total; same batch data required', async () => {
  const r = await call(bill.t, 'POST', `/api/stock/batches/${late}/transfer`, { toWarehouseId: depot, quantity: 100 });
  const b = (await batches()).filter((x) => x.batchNumber === 'LATE');
  return ok([[r, 200], [await call(bill.t, 'POST', `/api/stock/batches/${late}/transfer`, { toWarehouseId: depot, quantity: 9999 }), 409], [await receive(cardio, 'LATE', 5, day(701), { warehouseId: depot }), 409]],
    b.length === 2 && b.find((x) => x.warehouseId === depot).quantity === 100 && b.find((x) => x.id === late).quantity === 400, b);
});
await t('a recall blocks the batch in every warehouse', async () => {
  const r = await call(qa.t, 'POST', `/api/production/recall/${late}`, { reason: 'Test' }); const all = (await batches()).filter((b) => b.batchNumber === 'LATE').every((b) => b.blockedReason === 'Test');
  await call(qa.t, 'POST', `/api/production/recall/${late}`, { reason: '' }); return ok([[r, 200]], all && (await batches()).every((b) => !b.blockedReason));
});

// ---- customers and doctors ----
let shop, stockist, shop2, doc, doc2;
const customers = async (tk) => (await call(tk, 'GET', '/api/customers')).b;
const approvals = async (tk, kind) => (await call(tk, 'GET', '/api/approvals')).b.filter((a) => a.kind === kind);
const decide = (tk, kind, id, approve = true, note) => call(tk, 'POST', `/api/approvals/${kind}/${id}`, { approve, note });
await t('customer from a representative waits for approval, without credit', async () => {
  const r = await call(rep.t, 'POST', '/api/customers', { name: 'Corner Chemist', type: 'PHARMACY', phone: '9811111111', creditLimit: 99999, territoryId: delhi, city: 'Delhi' });
  const c = (await customers(rep.t)).find((x) => x.name === 'Corner Chemist'); shop = c.id;
  return ok([[r, 200]], c.status === 'PENDING' && c.creditLimit === 0 && c.assignedRepId === rep.id, c);
});
await t('no approval without a drug licence; then approved by billing, not by the manager', async () => {
  const [mine] = await approvals(bill.t, 'CUSTOMER'); const first = await decide(bill.t, 'CUSTOMER', mine.id);
  const c = (await customers(bill.t)).find((x) => x.id === shop);
  return ok([[first, 409], [await decide(boss.t, 'CUSTOMER', shop), 404], [await call(bill.t, 'PUT', `/api/customers/${shop}`, { ...c, drugLicense: 'DL-1', creditLimit: 0 }), 200], [await decide(bill.t, 'CUSTOMER', shop), 200], [await decide(bill.t, 'CUSTOMER', shop), 409]]);
});
await t('stockist supplies the shop; a shop cannot be a supplier', async () => {
  const a = await call(bill.t, 'POST', '/api/customers', { name: 'North Stockist', type: 'STOCKIST', drugLicense: 'DL-9', gstin: '07ABCDE9999F1Z5', territoryId: delhi, assignedRepId: rep.id, licenseExpiry: day(300) });
  stockist = (await customers(bill.t)).find((x) => x.name === 'North Stockist').id;
  const c = (await customers(bill.t)).find((x) => x.id === shop);
  const b = await call(bill.t, 'PUT', `/api/customers/${shop}`, { ...c, suppliedById: stockist }), s = (await customers(bill.t)).find((x) => x.id === stockist);
  return ok([[a, 200], [b, 200], [await call(bill.t, 'PUT', `/api/customers/${stockist}`, { ...s, suppliedById: shop }), 400]]);
});
await t('teams do not see each other', async () => {
  await call(rep2.t, 'POST', '/api/customers', { name: 'Chennai Meds', type: 'PHARMACY' });
  shop2 = (await customers(rep2.t)).find((x) => x.name === 'Chennai Meds').id;
  const names = async (tk) => (await customers(tk)).map((c) => c.name);
  return ok([[await call(rep.t, 'GET', `/api/crm/customers/${shop2}`), 404], [await call(boss.t, 'GET', `/api/crm/customers/${shop2}`), 404], [await call(admin.t, 'GET', `/api/crm/customers/${shop2}`), 200]],
    !(await names(rep.t)).includes('Chennai Meds') && !(await names(boss.t)).includes('Chennai Meds') && (await names(boss.t)).includes('Corner Chemist') && (await names(other.t)).length === 1);
});
await t('doctors: create, search, links, hidden from other teams', async () => {
  const a = await call(rep.t, 'POST', '/api/doctors', { name: 'Dr. Mehra', speciality: 'Cardiology', grade: 'A', city: 'Delhi' }); doc = a.b.id;
  const b = await call(rep.t, 'POST', '/api/doctors', { name: 'Dr. Rao', registrationNumber: 'R2', council: 'DMC', address: '2 Road', city: 'Delhi' }); doc2 = b.b.id;
  const list = await call(boss.t, 'GET', '/api/doctors?q=cardio');
  return ok([[a, 200], [b, 200], [await call(rep.t, 'POST', '/api/doctors', { name: 'Dr. Z', grade: 'Q' }), 400], [await call(rep.t, 'POST', '/api/doctors', { name: 'Copy', registrationNumber: 'R2', council: 'DMC' }), 409],
    [await call(rep.t, 'PUT', `/api/doctors/${doc}/links`, [{ customerId: shop, relation: 'NEARBY_PHARMACY' }]), 200], [await call(rep.t, 'PUT', `/api/doctors/${doc}/links`, [{ customerId: shop2, relation: 'NEARBY_PHARMACY' }]), 404],
    [await call(rep2.t, 'GET', `/api/crm/doctors/${doc}`), 404], [await call(rep.t, 'DELETE', `/api/doctors/${doc}`), 409]], list.b.total === 1 && list.b.rows[0].id === doc, list.b);
});
const pdf = (text = '%PDF-1.4 test') => { const f = new FormData(); f.append('file', new Blob([text], { type: 'application/pdf' }), 'licence.pdf'); return f; };
await t('documents are private and checked by content', async () => {
  const a = await call(rep.t, 'POST', `/api/documents/CUSTOMER/${shop}`, pdf()); const list = await call(rep.t, 'GET', `/api/documents/CUSTOMER/${shop}`);
  return ok([[a, 200], [await call(rep.t, 'POST', `/api/documents/CUSTOMER/${shop}`, pdf('<script>')), 400], [await call(rep.t, 'GET', `/api/documents/file/${a.b.id}`), 200], [await call(rep2.t, 'GET', `/api/documents/file/${a.b.id}`), 404],
    [await call(null, 'GET', `/api/documents/file/${a.b.id}`), 401], [await call(ed.t, 'GET', `/api/documents/file/${a.b.id}`), 404], [await call(rep2.t, 'GET', `/api/documents/CUSTOMER/${shop}`), 404]], list.b.length === 1);
});
await t('notes and follow-ups', async () => {
  const a = await call(rep.t, 'POST', '/api/crm/notes', { customerId: shop, kind: 'CALL', note: 'Asked for <b>rates</b>', followUpOn: day(2) });
  const f = (await call(rep.t, 'GET', '/api/crm/follow-ups')).b;
  const d = await call(rep.t, 'GET', `/api/crm/customers/${shop}`);
  return ok([[a, 200], [await call(rep.t, 'POST', '/api/crm/notes', { customerId: shop2, kind: 'CALL', note: 'x' }), 404], [await call(rep.t, 'POST', '/api/crm/notes', { kind: 'CALL', note: 'x' }), 400], [await call(rep2.t, 'POST', `/api/crm/follow-ups/${f[0].id}/done`), 404],
    [await call(rep.t, 'POST', `/api/crm/follow-ups/${f[0].id}/done`), 200]], f.length === 1 && d.b.timeline[0].note === 'Asked for rates' && d.b.supplier.id === stockist && d.b.doctors[0].id === doc, d.b);
});

// ---- tour plan ----
const entry = (d, x) => ({ day: d, activity: 'VISIT', ...x });
await t('beat and tour plan: submit, locked, approved by the right manager', async () => {
  const beat = await call(rep.t, 'POST', '/api/field/beats', { name: 'East', stops: [{ doctorId: doc }, { customerId: shop }] });
  const save = (e, tk = rep.t) => call(tk, 'PUT', `/api/field/plans/${month}`, e);
  const r = [[beat, 200], [await call(rep.t, 'POST', `/api/field/plans/${month}/submit`), 409], [await save([entry(today, { doctorId: doc }), entry(today, { doctorId: doc })]), 400], [await save([entry('2020-01-01', { doctorId: doc })]), 400], [await save([entry(today, { customerId: shop2 })]), 404],
    [await save([entry(today, { doctorId: doc }), entry(today, { customerId: shop }), { day: `${month}-01`, activity: 'MEETING', note: 'Team' }]), 200], [await call(rep.t, 'POST', `/api/field/plans/${month}/submit`), 200], [await save([]), 409]];
  const [p] = await approvals(boss.t, 'PLAN'); const none = await approvals(other.t, 'PLAN');
  r.push([await decide(other.t, 'PLAN', p.id), 404], [await decide(boss.t, 'PLAN', p.id, false), 400], [await decide(boss.t, 'PLAN', p.id, false, 'Add a clinic'), 200], [await save([entry(today, { doctorId: doc }), entry(today, { customerId: shop })]), 200], [await call(rep.t, 'POST', `/api/field/plans/${month}/submit`), 200], [await decide(boss.t, 'PLAN', p.id), 200]);
  const n = (await call(rep.t, 'GET', '/api/notifications')).b;
  return ok(r, none.length === 0 && n.some((x) => x.message.includes('Add a clinic')), { none, n });
});

// ---- field day ----
const now = Date.now(), min = 60000, at = (ago, lat = 28.61, lng = 77.2, accuracy = 20) => ({ at: now - ago * min, lat, lng, accuracy });
const sameDay = new Date(now - 60 * min).getDate() === new Date(now).getDate();
if (!sameDay) console.log('NOTE: run this after 01:00, the visits below need one hour of today');
const visit = (tk, v) => call(tk, 'POST', '/api/field/visits', v);
const id1 = randomUUID();
await t('visit needs a started day; clock and old work are checked', async () => ok([
  [await visit(rep.t, { clientId: id1, doctorId: doc, checkIn: at(50) }), 409], [await call(rep.t, 'POST', '/api/field/day/start', { at: now + 3600000 * 3 }), 400], [await call(rep.t, 'POST', '/api/field/day/start', { at: now - 5 * 86400000 }), 400],
  [await call(rep.t, 'POST', '/api/field/day/start', at(55)), 200], [await call(rep.t, 'POST', '/api/field/day/start', at(54)), 200],
]));
await t('check in, then check out; sent twice it is stored once', async () => {
  const a = await visit(rep.t, { clientId: id1, doctorId: doc, checkIn: at(20) });
  const report = await call(rep.t, 'POST', '/api/field/report', { day: today });
  const done = { clientId: id1, doctorId: doc, checkIn: at(20), checkOut: at(8), outcome: 'MET', notes: 'Good talk', products: [{ productId: cardio, response: 'POSITIVE' }], followUpOn: day(7), followUpNote: 'Bring study' };
  const b = await visit(rep.t, done), c = await visit(rep.t, done);
  const v = (await call(boss.t, 'GET', `/api/field/visits?${range}`)).b;
  return ok([[a, 200], [report, 409], [b, 200], [c, 200]], c.b.repeated && v.length === 1 && v[0].planned === true && v[0].flags === '' && v[0].minutes === 12 && v[0].products === 'Cardiol 50', v);
});
await t('a second visit to the same doctor on the day is refused, also at the same moment', async () => {
  const a = await visit(rep.t, { clientId: randomUUID(), doctorId: doc, checkIn: at(5) });
  const rs = await Promise.all([1, 2, 3].map(() => visit(rep.t, { clientId: randomUUID(), doctorId: doc2, checkIn: at(45), checkOut: at(44.5), outcome: 'MET' })));
  return ok([[a, 409]], rs.map((r) => r.s).sort().join() === '200,409,409', rs);
});
await t('suspicious visits carry warnings', async () => {
  const r = await visit(rep.t, { clientId: randomUUID(), customerId: shop, checkIn: at(19, 19.07, 72.87), checkOut: at(10), outcome: 'ORDER_TAKEN' });
  const v = (await call(boss.t, 'GET', `/api/field/visits?${range}`)).b, f = (x) => v.find(x).flags;
  return ok([[r, 200], [await visit(rep2.t, { clientId: randomUUID(), doctorId: doc, checkIn: at(1) }), 409]], f((x) => x.customerId === shop).includes('OVERLAPS') && f((x) => x.doctorId === doc2) === 'VERY_SHORT,SENT_LATER', v);
});
await t('other teams see no visits; manager sees the day', async () => {
  const a = (await call(other.t, 'GET', `/api/field/visits?${range}`)).b, b = (await call(boss.t, 'GET', `/api/field/team?day=${today}`)).b.find((x) => x.id === rep.id);
  return ok([], a.length === 0 && b.visits === 3 && b.planned === 2 && b.warnings === 2 && b.startAt !== null, [a, b]);
});
await t('RCPA: chemist only, share of competitors', async () => {
  const items = [{ productId: cardio, brand: 'Cardiol', quantity: 30 }, { productId: cardio, brand: 'Metolar', company: 'Cipla', quantity: 70 }];
  const a = await call(rep.t, 'POST', '/api/field/rcpa', { day: today, customerId: shop, doctorId: doc, feedback: 'Price', items }), b = await call(rep.t, 'POST', '/api/field/rcpa', { day: today, customerId: stockist, items });
  const r = (await call(boss.t, 'GET', `/api/field/rcpa?${range}`)).b, o = (await call(other.t, 'GET', `/api/field/rcpa?${range}`)).b;
  return ok([[a, 200], [b, 400]], r.products[0].ours === 30 && r.products[0].competitors === 70 && r.products[0].territory === 'Delhi East' && r.competitors[0].brand === 'Metolar' && o.entries.length === 0, r);
});

// ---- promotion and samples ----
let material;
await t('promotional material: file and second person needed, versions replace each other', async () => {
  const make = (x) => call(boss.t, 'POST', '/api/promo/materials', { title: 'Cardiol aid', kind: 'VISUAL_AID', productId: cardio, claimReference: 'PI section 5.1', validUntil: day(90), ...x });
  const a = await make(), early = await call(boss.t, 'POST', `/api/promo/materials/${a.b.id}/submit`); await call(boss.t, 'POST', `/api/documents/MATERIAL/${a.b.id}`, pdf());
  const hidden = (await call(rep.t, 'GET', '/api/promo')).b.materials.length;
  const r = [[a, 200], [await make({ claimReference: '' }), 400], [early, 409], [await call(boss.t, 'POST', `/api/promo/materials/${a.b.id}/submit`), 200], [await decide(boss.t, 'MATERIAL', a.b.id), 409], [await call(boss.t, 'POST', `/api/documents/MATERIAL/${a.b.id}`, pdf()), 409], [await decide(qa.t, 'MATERIAL', a.b.id), 200], [await call(rep.t, 'POST', '/api/promo/materials', {}), 403]];
  const b = await make({ replacesId: a.b.id }); await call(boss.t, 'POST', `/api/documents/MATERIAL/${b.b.id}`, pdf()); await call(boss.t, 'POST', `/api/promo/materials/${b.b.id}/submit`); r.push([await decide(qa.t, 'MATERIAL', b.b.id), 200]);
  const seen = (await call(rep.t, 'GET', '/api/promo')).b.materials; material = b.b.id;
  r.push([await call(rep.t, 'GET', `/api/documents/file/${seen[0].documentId}`), 200]);
  return ok(r, hidden === 0 && seen.length === 1 && seen[0].id === material && seen[0].version === 2, seen);
});
let samples;
await t('samples: released products only, approval, dispatch from stock, receipt', async () => {
  const before = (await batches()).find((b) => b.id === soon).quantity;
  const r = [[await call(rep.t, 'POST', '/api/samples', { productId: calm, quantity: 5, purpose: 'x' }), 409], [await call(rep.t, 'POST', '/api/samples', { productId: cardio, quantity: 20, purpose: 'New launch' }), 200]];
  const [a] = await approvals(boss.t, 'SAMPLE'); samples = a.id;
  r.push([await call(bill.t, 'POST', `/api/samples/${a.id}/dispatch`, { batchId: soon }), 409], [await decide(boss.t, 'SAMPLE', a.id), 200], [await call(rep.t, 'POST', `/api/samples/${a.id}/dispatch`, { batchId: soon }), 403], [await call(bill.t, 'POST', `/api/samples/${a.id}/dispatch`, { batchId: soon }), 200],
    [await call(bill.t, 'POST', `/api/samples/${a.id}/dispatch`, { batchId: soon }), 409], [await call(boss.t, 'POST', `/api/samples/${a.id}/received`), 409], [await call(rep.t, 'POST', `/api/samples/${a.id}/received`), 200]);
  return ok(r, before - (await batches()).find((b) => b.id === soon).quantity === 20);
});
await t('sample rules: doctor with registration only, 12 packs a year, never more than in the bag', async () => {
  const docs = []; for (const n of [1, 2]) docs.push((await call(rep.t, 'POST', '/api/doctors', { name: `Dr. S${n}`, registrationNumber: n === 1 ? `S${n}` : '', council: 'DMC', address: 'A' })).b.id);
  const give = (x, quantity) => visit(rep.t, { clientId: randomUUID(), checkIn: at(4), checkOut: at(1), outcome: 'MET', samples: [{ requestId: samples, quantity }], ...x });
  const r = [[await give({ doctorId: docs[1] }, 1), 409], [await give({ customerId: stockist }, 1), 400], [await give({ doctorId: docs[0] }, 13), 409], [await give({ doctorId: docs[0], products: [{ productId: cardio, materialId: material }] }, 12), 200]];
  const s = (await call(admin.t, 'GET', '/api/samples')).b, mine = (await call(rep.t, 'GET', '/api/samples')).b;
  // 12 packs x PTS 70 = 840, no sales yet: the 2% limit is exceeded
  return ok(r, mine.mine[0].remaining === 8 && near(s.compliance.value, 840) && s.compliance.exceeded && s.compliance.register[0].registrationNumber === 'S1' && mine.compliance === undefined, s.compliance);
});
await t('a refused sample leaves no half-saved visit', async () => { const v = (await call(boss.t, 'GET', `/api/field/visits?${range}`)).b; return ok([], v.filter((x) => x.name === 'Dr. S2').length === 0, v); });
await t('recall lists the doctors who got samples; unused ones are taken back', async () => {
  const r = await call(qa.t, 'GET', '/api/production/recall?batch=SOON');
  return ok([[r, 200], [await call(bill.t, 'POST', `/api/samples/${samples}/return`, { quantity: 9 }), 400], [await call(bill.t, 'POST', `/api/samples/${samples}/return`, { quantity: 8 }), 200]], r.b[0].samples[0].name === 'Dr. S1' && r.b[0].samples[0].quantity === 12, r.b);
});

// ---- day report ----
await t('day report locks the day; approval teaches the location', async () => {
  const a = await call(rep.t, 'POST', '/api/field/report', { day: today, summary: 'Fine' }), again = await call(rep.t, 'POST', '/api/field/report', { day: today }), more = await visit(rep.t, { clientId: randomUUID(), customerId: stockist, checkIn: at(1), checkOut: at(0), outcome: 'MET' });
  const [d] = await approvals(boss.t, 'DAY'); const b = await decide(boss.t, 'DAY', d.id), c = await call(rep.t, 'GET', `/api/crm/doctors/${doc}`);
  return ok([[a, 200], [again, 409], [more, 409], [b, 200], [await call(rep.t, 'POST', '/api/field/day/end', at(0)), 200]], d.detail.includes('warnings') && near(c.b.doctor.latitude, 28.61), [d, c.b.doctor]);
});

// ---- leave and expenses ----
await t('leave: overlap refused, approved leave blocks the day, own request cannot be approved', async () => {
  const ask = (tk, f, to) => call(tk, 'POST', '/api/claims/leaves', { kind: 'SICK', fromDay: f, toDay: to, reason: 'Fever' });
  const r = [[await ask(rep2.t, today, day(1)), 200], [await ask(rep2.t, day(1), day(2)), 409], [await ask(boss.t, day(3), day(3)), 200]];
  const [l] = await approvals(other.t, 'LEAVE'); r.push([await decide(other.t, 'LEAVE', l.id), 200], [await call(rep2.t, 'POST', '/api/field/day/start', at(1)), 409]);
  const mine = (await approvals(boss.t, 'LEAVE')).length, a = await approvals(admin.t, 'LEAVE'); r.push([await decide(boss.t, 'LEAVE', a[0].id), 409], [await decide(admin.t, 'LEAVE', a[0].id), 200]);
  return ok(r, mine === 0);
});
await t('the same request sent three times at once is stored once', async () => {
  const leave = await Promise.all([1, 2, 3].map(() => call(other.t, 'POST', '/api/claims/leaves', { kind: 'CASUAL', fromDay: day(5), toDay: day(6), reason: 'x' })));
  const allowance = await Promise.all([1, 2, 3].map(() => call(other.t, 'POST', '/api/claims/expenses', { day: today, kind: 'DAILY_ALLOWANCE', amount: 300 })));
  return ok([], [leave, allowance].every((rs) => rs.map((r) => r.s).sort().join() === '200,409,409'), [leave, allowance]);
});
await t('expenses: km rate, receipts, manager, finance, paid', async () => {
  const claim = (x) => call(rep.t, 'POST', '/api/claims/expenses', { day: today, ...x });
  const a = await claim({ kind: 'TRAVEL', fromPlace: 'Delhi', toPlace: 'Noida', distanceKm: 25, amount: 99999 });
  const r = [[a, 200], [await claim({ kind: 'GIFT', amount: 10 }), 400], [await claim({ kind: 'OTHER', amount: 10 }), 400], [await claim({ kind: 'DAILY_ALLOWANCE', amount: 300 }), 200], [await claim({ kind: 'DAILY_ALLOWANCE', amount: 300 }), 409], [await call(rep.t, 'POST', `/api/documents/EXPENSE/${a.b.id}`, pdf()), 200]];
  const inbox = (await approvals(boss.t, 'EXPENSE')).find((x) => x.id === a.b.id);
  r.push([await decide(boss.t, 'EXPENSE_FINANCE', a.b.id), 409], [await decide(boss.t, 'EXPENSE', a.b.id), 200], [await call(bill.t, 'POST', `/api/claims/expenses/${a.b.id}/paid`, { reference: 'N1' }), 409], [await decide(bill.t, 'EXPENSE_FINANCE', a.b.id), 200], [await call(rep.t, 'POST', `/api/claims/expenses/${a.b.id}/paid`, { reference: 'N1' }), 403],
    [await call(bill.t, 'POST', `/api/claims/expenses/${a.b.id}/paid`, { reference: 'N1' }), 200], [await call(rep.t, 'DELETE', `/api/claims/expenses/${a.b.id}`), 409], [await call(rep.t, 'POST', `/api/documents/EXPENSE/${a.b.id}`, pdf()), 409]);
  const e = (await call(rep.t, 'GET', `/api/claims?${range}`)).b.expenses.find((x) => x.id === a.b.id), o = (await call(rep2.t, 'GET', `/api/claims?${range}`)).b.expenses;
  return ok(r, near(e.amount, 100) && e.status === 'PAID' && inbox.detail.includes('1 receipts') && o.length === 0, [e, inbox, o]);
});

// ---- schemes, quotations, orders ----
const scheme = (x) => call(boss.t, 'POST', '/api/schemes', { name: 'Ten plus one', kind: 'FREE_GOODS', productId: cardio, minQuantity: 10, freeQuantity: 1, customerTypes: ['PHARMACY', 'STOCKIST'], fromDay: day(-1), toDay: day(30), taxNote: 'GST on net value', ...x });
const order = (tk, x) => call(tk, 'POST', '/api/orders', { kind: 'ORDER', customerId: shop, items: [{ productId: cardio, quantity: 25 }], ...x });
await t('scheme works only after another person approved it', async () => {
  const r = [[await scheme(), 200], [await scheme({ customerTypes: ['DOCTOR'] }), 400], [await scheme({ taxNote: '' }), 400], [await scheme({ name: 'Half year', kind: 'PERCENT', discountPercent: 12, minQuantity: 100 }), 200]];
  const pre = (await call(rep.t, 'POST', '/api/orders/preview', { customerId: shop, items: [{ productId: cardio, quantity: 25 }] })).b;
  for (const s of await approvals(bill.t, 'SCHEME')) r.push([await decide(boss.t, 'SCHEME', s.id), 409], [await decide(bill.t, 'SCHEME', s.id), 200]);
  const view = async (customerId, quantity) => (await call(rep.t, 'POST', '/api/orders/preview', { customerId, items: [{ productId: cardio, quantity }] })).b;
  const a = await view(shop, 25), b = await view(stockist, 100);
  return ok(r, pre.lines.length === 1 && a.lines.length === 2 && a.lines[1].quantity === 2 && near(a.taxable, 2000) && near(a.gst, 100) && b.lines.length === 1 && near(b.taxable, 6160), [pre, a, b]);
});
let so;
await t('order by a representative: list price, approval, invoice from the batch that expires first', async () => {
  const a = await order(rep.t, { items: [{ productId: cardio, quantity: 50, rate: 1 }] }); so = a.b.id;
  const r = [[a, 200], [await order(rep.t, { items: [{ productId: bare, quantity: 1 }] }), 409], [await order(rep.t, { customerId: shop2 }), 404], [await call(bill.t, 'POST', `/api/orders/${so}/fulfil`, {}), 409], [await decide(other.t, 'ORDER', so), 404], [await decide(boss.t, 'ORDER', so), 200], [await call(rep.t, 'POST', `/api/orders/${so}/fulfil`, {}), 403]];
  const f = await call(bill.t, 'POST', `/api/orders/${so}/fulfil`, {}); r.push([f, 200], [await call(bill.t, 'POST', `/api/orders/${so}/fulfil`, {}), 409]);
  const i = (await call(bill.t, 'GET', `/api/invoices/${f.b.invoiceId}`)).b, o = (await call(rep.t, 'GET', `/api/orders/${so}`)).b;
  // SOON holds 40 packs after the samples: 40 + 10 charged, 5 free
  return ok(r, f.b.complete && i.items[0].batchNumber === 'SOON' && i.items[0].quantity === 40 && near(i.invoice.taxable, 4000) && near(i.invoice.total, 4200) && o.items.every((x) => Number(x.delivered) === x.quantity) && o.items[1].quantity === 5, [f.b, i, o]);
});
await t('cancelling the invoice opens the order again', async () => {
  const inv = (await call(bill.t, 'GET', `/api/orders/${so}`)).b.invoices[0].id, c = await call(admin.t, 'POST', `/api/invoices/${inv}/cancel`, { reason: 'Test' }), o = (await call(bill.t, 'GET', `/api/orders/${so}`)).b, f = await call(bill.t, 'POST', `/api/orders/${so}/fulfil`, {});
  return ok([[c, 200], [f, 200]], o.items.every((x) => Number(x.delivered) === 0));
});
await t('partial delivery, rest later; two deliveries at once never exceed the order', async () => {
  const a = await order(bill.t, { customerId: stockist, items: [{ productId: calm, quantity: 30 }] }); const none = await call(bill.t, 'POST', `/api/orders/${a.b.id}/fulfil`, {});
  await receive(calm, 'C1', 20, day(400)); const first = await call(bill.t, 'POST', `/api/orders/${a.b.id}/fulfil`, {}); await receive(calm, 'C2', 100, day(500));
  const rs = await Promise.all([1, 2, 3].map(() => call(bill.t, 'POST', `/api/orders/${a.b.id}/fulfil`, {})));
  const o = (await call(bill.t, 'GET', `/api/orders/${a.b.id}`)).b;
  return ok([[a, 200], [none, 409], [first, 200]], !first.b.complete && rs.filter((r) => r.s === 200).length === 1 && Number(o.items[0].delivered) === 30, [first.b, rs, o]);
});
await t('high discount needs a second person even for billing', async () => {
  const a = await order(bill.t, { items: [{ productId: cardio, quantity: 1, discountPercent: 30 }] }), o = (await call(bill.t, 'GET', `/api/orders/${a.b.id}`)).b.order;
  return ok([[a, 200], [await decide(bill.t, 'ORDER', a.b.id), 409], [await decide(admin.t, 'ORDER', a.b.id, false, 'Too much'), 200]], o.status === 'PENDING');
});
await t('quotation keeps its price, is used once, and wins the lead', async () => {
  const l = await call(rep.t, 'POST', '/api/crm/leads', { company: 'City Hospital', phone: '98', expectedValue: 50000 });
  const q = await order(rep.t, { kind: 'QUOTE', leadId: l.b.id, validUntil: day(10), items: [{ productId: cardio, quantity: 5 }] });
  const p = (await call(S, 'GET', '/api/stock/products')).b.find((x) => x.id === cardio); await call(S, 'PUT', `/api/stock/products/${cardio}`, { ...p, ptr: 90 });
  const stage = (await call(rep.t, 'GET', '/api/crm/leads')).b[0].stage;
  const c = await call(rep.t, 'POST', `/api/orders/${q.b.id}/convert`), o = (await call(rep.t, 'GET', `/api/orders/${c.b.id}`)).b, lead = (await call(rep.t, 'GET', '/api/crm/leads')).b[0]; await call(S, 'PUT', `/api/stock/products/${cardio}`, { ...p, ptr: 80 });
  return ok([[l, 200], [q, 200], [c, 200], [await call(rep.t, 'POST', `/api/orders/${q.b.id}/convert`), 409], [await order(rep.t, { kind: 'QUOTE' }), 400], [await call(rep.t, 'POST', `/api/orders/${c.b.id}/cancel`), 200], [await call(rep2.t, 'GET', `/api/orders/${c.b.id}`), 404]], near(o.items[0].rate, 80) && o.order.status === 'PENDING' && stage === 'QUOTED' && lead.stage === 'WON', [o, lead, stage]);
});
await t('lead to customer; lost needs a reason', async () => {
  const l = await call(rep.t, 'POST', '/api/crm/leads', { company: 'New Clinic' }); const c = await call(rep.t, 'POST', `/api/crm/leads/${l.b.id}/customer`, { type: 'CLINIC' });
  return ok([[c, 200], [await call(rep.t, 'POST', `/api/crm/leads/${l.b.id}/customer`, { type: 'CLINIC' }), 409], [await call(rep.t, 'PUT', `/api/crm/leads/${l.b.id}`, { company: 'New Clinic', stage: 'LOST' }), 400], [await call(rep2.t, 'PUT', `/api/crm/leads/${l.b.id}`, { company: 'x' }), 404], [await order(rep.t, { customerId: c.b.id }), 409], [await decide(bill.t, 'CUSTOMER', c.b.id), 200]]);
});
await t('secondary order stays out of our stock, invoices and primary sales', async () => {
  const a = await order(rep.t, { supplierId: stockist }); await decide(boss.t, 'ORDER', a.b.id); const n = (await call(bill.t, 'GET', `/api/invoices?${range}`)).b.length;
  return ok([[a, 200], [await call(bill.t, 'POST', `/api/orders/${a.b.id}/fulfil`, {}), 409], [await call(rep.t, 'POST', `/api/orders/${a.b.id}/supplied`), 200], [await order(rep.t, { supplierId: shop }), 400]], (await call(bill.t, 'GET', `/api/invoices?${range}`)).b.length === n);
});
await t('expired drug licence and unapproved customer cannot be invoiced', async () => {
  const s = (await customers(bill.t)).find((x) => x.id === stockist); const p = (await call(S, 'GET', `/api/products/${calm}`)).b; await call(S, 'PUT', `/api/products/${calm}`, { ...p, prescriptionType: 'SCHEDULE_H' });
  await call(bill.t, 'PUT', `/api/customers/${stockist}`, { ...s, licenseExpiry: day(-1) }); const batchId = (await batches()).find((b) => b.batchNumber === 'C2').id;
  const inv = (customerId) => call(bill.t, 'POST', '/api/invoices', { customerId, pricesIncludeTax: false, items: [{ batchId, quantity: 1 }] });
  const a = await inv(stockist); await call(bill.t, 'PUT', `/api/customers/${stockist}`, s);
  return ok([[a, 409], [await inv(shop2), 409], [await inv(stockist), 200]], a.b.error.includes('expired'), a.b);
});

// ---- stockist statements ----
await t('stockist statement: differences counted, previous closing becomes opening', async () => {
  const previous = local(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)).slice(0, 7);
  const put = (m, l, tk = rep.t) => call(tk, 'PUT', '/api/distributors/statements', { customerId: stockist, month: m, lines: [l] });
  const a = await put(previous, { productId: calm, opening: 0, received: 50, sold: 30, closing: 20 }), next = (await call(rep.t, 'GET', `/api/distributors/${stockist}/statements/${month}`)).b.find((x) => x.id === calm);
  const b = await put(month, { productId: calm, opening: 20, received: 31, sold: 10, closing: 40 }), c = await put(month, { productId: calm, opening: 20, received: 31, sold: 10, closing: 40 });
  const d = (await call(boss.t, 'GET', `/api/distributors?from=${month}-01&to=${today}`)).b;
  return ok([[a, 200], [b, 200], [c, 200], [await put(month, { productId: calm, opening: 1 }), 400], [await put('2099-01', {}), 400], [await put(month, {}, rep2.t), 404]], a.b.differences === 0 && b.b.differences === 1 && next.opening === 20 && Number(next.invoiced) === 31 && d.length === 1 && near(d[0].secondarySales, 800) && near(d[0].primarySales, 2170) && near(d[0].reportedStock, 3200), [a.b, b.b, next, d]);
});

// ---- analytics ----
await t('analytics agree with the records, per team', async () => {
  const q = `from=${month}-01&to=${today}`, a = await call(admin.t, 'GET', `/api/analytics?${q}`), b = (await call(boss.t, 'GET', `/api/analytics?${q}`)).b, o = (await call(other.t, 'GET', `/api/analytics?${q}`)).b;
  const rp = a.b.reps.find((x) => x.id === rep.id), unit = (n) => a.b.territories.find((x) => x.name === n), cov = (k) => b.coverage.find((x) => x.id === k), tot = a.b.totals;
  // primary: order 4000 + stockist 30 x 70 + 1 x 70
  return ok([[a, 200], [await call(rep.t, 'GET', `/api/analytics?${q}`), 200], [await call(admin.t, 'GET', '/api/analytics?from=2020-01-01&to=2026-01-01'), 400]],
    near(tot.primarySales, 6170) && near(tot.secondarySales, 800) && near(b.totals.primarySales, 6170) && near(o.totals.primarySales, 0) && near(rp.sales, 6170) && near(rp.salesTarget, 10000) && rp.visits === 4 && rp.doctorVisits === 3 && Number(rp.plannedDone) === 2 && rp.planned === 2
    && near(unit('North').primarySales, 6170) && near(unit('Delhi East').secondarySales, 800) && Number(cov('DOCTOR').visited) === 3 && cov('DOCTOR').total === 4 && near(rp.expenses, 100) && near(a.b.trend.at(-1).primarySales, 6170), { tot, rp, cov: b.coverage, terr: a.b.territories, trend: a.b.trend });
});
await t('money to collect', async () => { const r = (await call(rep.t, 'GET', '/api/crm/receivables')).b, o = (await call(rep2.t, 'GET', '/api/crm/receivables')).b; return ok([], r.length === 2 && r.some((x) => near(x.due, 4200)) && o.length === 0, r); });

// ---- import, modules, connector ----
await t('import: all or nothing, with line numbers', async () => {
  const a = await call(admin.t, 'POST', '/api/import/doctors', [{ name: 'Dr. One', territory: 'Delhi East', repEmail: rep.email }, { name: 'Dr. Two', territory: 'Nowhere' }]), none = (await call(admin.t, 'GET', '/api/doctors?q=Dr. One')).b.total;
  const b = await call(admin.t, 'POST', '/api/import/doctors', [{ name: 'Dr. One', territory: 'Delhi East', repEmail: rep.email }]), c = await call(admin.t, 'POST', '/api/import/customers', [{ name: 'Imported', type: 'pharmacy', drugLicense: 'D', licenseExpiry: '2027-03-31', creditLimit: '1,000' }]);
  const d = await call(admin.t, 'POST', '/api/import/products', [{ name: 'Imp 1', category: 'New Range', mrp: '10', ptr: '8', hsnCode: '3004', gstRate: '5' }]), e = await call(admin.t, 'POST', '/api/import/products', [{ name: 'Imp 2', category: 'New Range', mrp: '5', ptr: '8' }]);
  return ok([[a, 200], [b, 200], [c, 200], [d, 200], [e, 200]], a.b.imported === 0 && a.b.errors[0].startsWith('Line 3') && none === 0 && b.b.imported === 1 && c.b.imported === 1 && d.b.imported === 1 && e.b.errors.length === 1, [a.b, b.b, c.b, d.b, e.b]);
});
await t('import: a line the database refuses does not hide the problems of the next lines', async () => {
  const twin = { council: 'DMC', registrationNumber: 'TWIN-1', city: 'Delhi' };
  const r = await call(admin.t, 'POST', '/api/import/doctors', [{ name: 'Dr. Twin A', ...twin }, { name: 'Dr. Twin B', ...twin }, { name: 'Dr. Three', territory: 'Nowhere' }, { name: 'Dr. Four' }]);
  return ok([[r, 200]], r.b.imported === 0 && r.b.errors.length === 2 && r.b.errors[0].startsWith('Line 3') && r.b.errors[1].startsWith('Line 4') && (await call(admin.t, 'GET', '/api/doctors?q=Dr. Twin')).b.total === 0, r.b);
});
await t('capitals make no difference: sign-in, accounts, products, search', async () => {
  const twice = await call(S, 'POST', '/api/users', { name: 'Again', email: rep.email.toUpperCase(), password: 'Staff#1234567', role: 'ROLE_MR' }), upper = await call(null, 'POST', '/api/auth/login', { email: rep.email.toUpperCase(), password: 'Staff#1234567' });
  const sku = await call(S, 'PUT', `/api/stock/products/${calm}`, { sku: 'car50' }), found = await call(S, 'GET', '/api/doctors?q=MEHRA');
  return ok([[twice, 409], [upper, 200], [sku, 409], [found, 200], [await call(upper.b.accessToken, 'GET', '/api/account'), 200]], found.b.total === 1, found.b);
});
await t('module switched off by the super admin only, then refused for everybody', async () => {
  const no = await call(admin.t, 'POST', '/api/settings', { module_field: 'false' }), yes = await call(S, 'POST', '/api/settings', { module_field: 'false' });
  const a = await call(rep.t, 'GET', '/api/field/today'), b = await call(S, 'GET', '/api/field/today'), c = await call(rep.t, 'GET', '/api/doctors'); await call(S, 'POST', '/api/settings', { module_field: 'true' });
  const pub = (await call(null, 'GET', '/api/settings')).b;
  return ok([[no, 400], [yes, 200], [a, 403], [b, 403], [c, 200], [await call(rep.t, 'GET', '/api/field/today'), 200]], !('crm_km_rate' in pub), pub);
});
await t('connector: signed message about an invoice, private addresses refused in production', async () => {
  const got = []; const server = http.createServer((q, r) => { let b = ''; q.on('data', (c) => { b += c; }); q.on('end', () => { got.push({ h: q.headers, b }); r.end(); }); }); await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
  const h = await call(admin.t, 'POST', '/api/webhooks', { url: `http://127.0.0.1:${server.address().port}/hook`, events: ['invoice.created'] });
  if (h.s === 400) { server.close(); return true; } // started without app.webhooks.allow-private, as in production
  await call(bill.t, 'POST', '/api/invoices', { items: [{ batchId: late, quantity: 1 }], payment: { mode: 'CASH' } });
  for (let i = 0; i < 25 && !got.length; i++) await new Promise((r) => { setTimeout(r, 1000); }); server.close();
  return ok([[h, 200], [await call(admin.t, 'DELETE', `/api/webhooks/${h.b.id}`), 200]], got.length === 1 && got[0].h['x-signature'] === 'sha256=' + createHmac('sha256', h.b.secret).update(got[0].b).digest('hex') && JSON.parse(got[0].b).event === 'invoice.created', got);
});
await t('a person with records cannot be deleted', async () => ok([[await call(admin.t, 'DELETE', `/api/users/${rep.id}`), 409]]));

// ---- sign-in security ----
await t('a password chosen by the administrator must be replaced first', async () => {
  const email = 'fresh@qa.test', first = 'Given#1234567', own = 'Chosen#1234567';
  const made = await call(S, 'POST', '/api/users', { name: 'Fresh', email, password: first, role: 'ROLE_MR', temporaryPassword: true });
  const token = await login(email, first), me = await call(token, 'GET', '/api/account'), blocked = await call(token, 'GET', '/api/field/today');
  const same = await call(token, 'PUT', '/api/account/password', { currentPassword: first, newPassword: first });
  const changed = await call(token, 'PUT', '/api/account/password', { currentPassword: first, newPassword: own });
  return ok([[made, 200], [me, 200], [blocked, 403], [same, 400], [changed, 200], [await call(changed.b.accessToken, 'GET', '/api/field/today'), 200]], me.b.passwordTemporary === true);
});
await t('failed sign-ins are in the activity log', async () => {
  await call(null, 'POST', '/api/auth/login', { email: 'intruder@qa.test', password: 'wrong' });
  const log = await call(S, 'GET', '/api/activity');
  return ok([[log, 200]], log.b.some((e) => e.userEmail === 'intruder@qa.test' && e.method === 'FAILED'));
});
await t('orders and stock history can be searched', async () => {
  const all = await call(S, 'GET', '/api/orders?' + range), hit = all.b[0] && await call(S, 'GET', '/api/orders?' + range + '&q=' + encodeURIComponent(all.b[0].number)), none = await call(S, 'GET', '/api/orders?' + range + '&q=%25');
  return ok([[all, 200], [hit, 200], [none, 200], [await call(S, 'GET', '/api/stock/movements?' + range + '&q=zzz'), 200]], hit.b.length >= 1 && none.b.length === 0);
});

console.log(`\nCRM checks: ${pass + fail}  PASS ${pass}  FAIL ${fail}`);
process.exitCode = fail ? 1 : 0;
