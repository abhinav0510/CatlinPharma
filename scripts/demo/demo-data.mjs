// Fills an EMPTY installation with a made-up pharmaceutical company, through the same API as the screens, so every rule applies.
// Started by demo.ps1. usage: node demo-data.mjs <server url> <super admin e-mail> <password>
// All names are invented and the phone numbers do not exist.
import { randomUUID } from 'node:crypto';

const [, , BASE, EMAIL, PASSWORD] = process.argv;
const STAFF = 'Demo#12345';
const call = async (token, method, path, body) => {
  const form = body instanceof FormData;
  const r = await fetch(BASE + path, { method, headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(!form && body !== undefined && { 'Content-Type': 'application/json' }) }, body: form ? body : body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  if (!r.ok) throw Error(`${method} ${path}: ${r.status} ${text}`);
  try { return JSON.parse(text); } catch { return text; }
};
const login = async (email, password) => (await call(null, 'POST', '/api/auth/login', { email, password })).accessToken;
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };
let seed = 7; const random = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; }; // the same demo every time
const pick = (list) => list[random(list.length)];
let phones = 0; const phone = () => `00000${String(++phones).padStart(5, '0')}`;

const S = await login(EMAIL, PASSWORD);
if ((await call(S, 'GET', '/api/users')).length > 1) throw Error('This installation already has data. The demo needs an empty one.');

await call(S, 'POST', '/api/settings', {
  site_name: 'Arogya Demo Pharma', contact_email: 'info@demo.test', contact_phone: phone(), office_address: 'Plot 12, Industrial Area\nBaddi, Himachal Pradesh 173205', business_type: 'MANUFACTURER', company_gstin: '02ABCDE1234F1Z5', drug_license: 'DEMO-MFG-001',
  hero_title: 'Medicines made with care', about_text: 'A made-up company that shows what this software can do.', theme_primary: '#0f766e', theme_dark: '#134e4a', theme_accent: '#d97706', crm_km_rate: '4', crm_discount_limit: '10', invoice_terms: 'Demo invoice, not valid for trade.',
});

// ---- people and areas ----
const person = async (name, role) => {
  const email = `${name.split(' ')[0].toLowerCase()}@demo.test`;
  const { id } = await call(S, 'POST', '/api/users', { name, email, password: STAFF, role });
  return { id, name, email, t: await login(email, STAFF) };
};
const owner = await person('Anita Owner', 'ROLE_ADMIN'), quality = await person('Kavita Quality', 'ROLE_QUALITY'), factory = await person('Suresh Factory', 'ROLE_PRODUCTION'), billing = await person('Bina Billing', 'ROLE_BILLING');
const managers = [await person('Meera Manager', 'ROLE_MANAGER'), await person('Vikram Manager', 'ROLE_MANAGER')];
await person('Esha Editor', 'ROLE_EDITOR');
const unit = async (level, name, parentId) => { await call(S, 'POST', '/api/org/units', { level, name, parentId }); return (await call(S, 'GET', '/api/org')).units.find((u) => u.name === name).id; };
for (const name of ['Cardio and diabetes', 'General medicine']) await call(S, 'POST', '/api/org/divisions', { name });
const divisions = (await call(S, 'GET', '/api/org')).divisions;
const areas = [['North Zone', managers[0], [['Delhi East', 'Delhi', 'Ravi Kumar'], ['Delhi South', 'Delhi', 'Neha Singh'], ['Chandigarh', 'Chandigarh', 'Harpreet Gill']]], ['West Zone', managers[1], [['Mumbai Central', 'Mumbai', 'Sameer Patil'], ['Pune', 'Pune', 'Pooja Joshi'], ['Ahmedabad', 'Ahmedabad', 'Kiran Shah']]]];
const reps = [];
for (const [zone, boss, territories] of areas) {
  const zoneId = await unit('Zone', zone);
  await call(S, 'PUT', `/api/org/staff/${boss.id}`, { unitId: zoneId, designation: 'Area sales manager', joinedOn: '2023-04-01' });
  for (const [territory, city, name] of territories) {
    const rep = await person(name, 'ROLE_MR'); rep.unit = await unit('Territory', territory, zoneId); rep.city = city; rep.boss = boss;
    await call(S, 'PUT', `/api/org/staff/${rep.id}`, { managerId: boss.id, unitId: rep.unit, designation: 'Medical representative', employeeCode: `E${100 + reps.length}`, divisionId: divisions[reps.length % 2].id, joinedOn: '2024-06-01' });
    for (let back = 0; back < 3; back++) { // this month and the two before
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - back); const month = d.toLocaleDateString('en-CA').slice(0, 7);
      await call(S, 'POST', '/api/org/targets', { userId: rep.id, month, metric: 'SALES', value: 34000 + 2000 * reps.length });
      await call(S, 'POST', '/api/org/targets', { userId: rep.id, month, metric: 'DOCTOR_VISITS', value: 90 });
    }
    reps.push(rep);
  }
}

// ---- products with stock ----
const category = {}; for (const name of ['Cardiology', 'Diabetes', 'Antibiotics', 'General medicine']) { await call(S, 'POST', '/api/categories', { name }); category[name] = (await call(S, 'GET', '/api/categories')).find((c) => c.name === name).id; }
const products = [];
for (const [name, generic, strength, form, area, pack, mrp, division] of [
  ['Democard 25', 'Metoprolol', '25 mg', 'Tablet', 'Cardiology', '10 tablets', 62, 0], ['Democard 50', 'Metoprolol', '50 mg', 'Tablet', 'Cardiology', '10 tablets', 98, 0], ['Arotel 40', 'Telmisartan', '40 mg', 'Tablet', 'Cardiology', '15 tablets', 128, 0],
  ['Glyarog 500', 'Metformin', '500 mg', 'Tablet', 'Diabetes', '20 tablets', 54, 0], ['Glyarog G1', 'Glimepiride + Metformin', '1 mg + 500 mg', 'Tablet', 'Diabetes', '15 tablets', 112, 0], ['Arocillin 500', 'Amoxicillin', '500 mg', 'Capsule', 'Antibiotics', '10 capsules', 92, 1],
  ['Arozith 500', 'Azithromycin', '500 mg', 'Tablet', 'Antibiotics', '3 tablets', 118, 1], ['Pantaro 40', 'Pantoprazole', '40 mg', 'Tablet', 'General medicine', '15 tablets', 135, 1], ['Aropara 650', 'Paracetamol', '650 mg', 'Tablet', 'General medicine', '15 tablets', 31, 1], ['Aroron syrup', 'Iron + Folic acid', '200 ml', 'Syrup', 'General medicine', '200 ml bottle', 145, 1],
]) {
  const { id } = await call(S, 'POST', '/api/products', { name, category: { id: category[area] }, packSize: pack, description: `${generic} ${strength}. Invented product for the demonstration.`, prescriptionType: name.startsWith('Aropara') ? 'OTC' : 'SCHEDULE_H', isActive: true, isFeatured: products.length < 4 });
  const ptr = Math.round(mrp * 0.72 * 100) / 100, pts = Math.round(mrp * 0.65 * 100) / 100, cost = Math.round(mrp * 0.28 * 100) / 100;
  await call(S, 'PUT', `/api/stock/products/${id}`, { hsnCode: '30049099', gstRate: 5, reorderLevel: 300, brand: name.split(' ')[0], genericName: generic, dosageForm: form, strength, sku: `SKU-${101 + products.length}`, divisionId: divisions[division].id, mrp, ptr, pts, sampleAllowed: products.length < 4, packs: [{ name: 'Box', units: 10 }, { name: 'Case', units: 200 }] });
  const batch = (n, quantity, expiry) => call(billing.t, 'POST', '/api/stock/batches', { productId: id, batchNumber: `AD${products.length + 1}${n}`, quantity, expiryDate: day(expiry), mrp, purchasePrice: cost, tradePrice: ptr, stockistPrice: pts, supplier: 'Opening stock' });
  await batch('A', 900 + random(400), products.length === 2 ? 55 : 180 + random(200));
  const fresh = await batch('B', products.length === 8 ? 40 : 2500, 500 + random(200));
  products.push({ id, name, mrp, ptr, pts, batch: fresh.id });
}
await call(billing.t, 'POST', '/api/stock/warehouses', { name: 'Mumbai depot', address: 'Bhiwandi' });

// ---- factory ----
const make = (path, body, who = factory) => call(who.t, 'POST', `/api/production${path}`, body);
for (const [name, type, unitName, quantity, unitCost] of [['Metoprolol succinate IP', 'RAW', 'kg', 120, 3200], ['Microcrystalline cellulose', 'RAW', 'kg', 400, 180], ['Blister foil', 'PACKING', 'kg', 90, 420], ['Carton', 'PACKING', 'pcs', 20000, 1.2]]) {
  await make('/materials', { name, type, unit: unitName, reorderLevel: quantity / 5 });
  const m = (await call(factory.t, 'GET', '/api/production')).materials.find((x) => x.name === name);
  await make('/lots', { materialId: m.id, lotNumber: `L-${m.id}01`, supplier: 'Demo Suppliers', supplierInvoice: `S/${m.id}`, receivedQuantity: quantity, unitCost, expiryDate: day(700) });
}
const lots = (await call(factory.t, 'GET', '/api/production')).lots;
for (const lot of lots.filter((l) => l.materialName !== 'Carton')) await make(`/lots/${lot.id}/decision`, { approved: true, reference: `COA-${lot.id}` }, quality); // the cartons still wait in quarantine
const lot = (name) => lots.find((l) => l.materialName === name).id;
const card = products[1], batchOf = (batchNumber, kg) => make('/batches', { productId: card.id, batchNumber, mfgDate: day(0), expiryDate: day(720), plannedQuantity: 5000, mrp: card.mrp, tradePrice: card.ptr, stockistPrice: card.pts, materials: [{ lotId: lot('Metoprolol succinate IP'), quantity: kg }, { lotId: lot('Blister foil'), quantity: 12 }] });
const released = await batchOf('DC5001', 2.6); await make(`/batches/${released.id}/output`, { quantity: 4920, note: 'Yield normal' }); await make(`/batches/${released.id}/decision`, { approved: true, reference: 'QC-5001' }, quality);
const waiting = await batchOf('DC5002', 2.6); await make(`/batches/${waiting.id}/output`, { quantity: 4875 });
await batchOf('DC5003', 2.6);

// ---- schemes: proposed by a manager, approved by billing ----
const approvals = (who, kind) => call(who.t, 'GET', '/api/approvals').then((l) => l.filter((a) => a.kind === kind));
const decide = (who, kind, id) => call(who.t, 'POST', `/api/approvals/${kind}/${id}`, { approve: true });
await call(managers[0].t, 'POST', '/api/schemes', { name: 'Democard 10 + 1', kind: 'FREE_GOODS', productId: card.id, minQuantity: 10, freeQuantity: 1, customerTypes: ['PHARMACY', 'STOCKIST'], fromDay: day(-1), toDay: day(60), taxNote: 'GST on the net value' });
for (const s of await approvals(billing, 'SCHEME')) await decide(billing, 'SCHEME', s.id);

// ---- customers and doctors ----
const firstNames = ['Aarav', 'Diya', 'Kabir', 'Isha', 'Rohan', 'Tara', 'Nikhil', 'Sana', 'Arjun', 'Leela', 'Farhan', 'Maya'], lastNames = ['Mehra', 'Rao', 'Iyer', 'Bose', 'Nair', 'Khanna', 'Desai', 'Sethi'], specialities = ['Cardiology', 'Diabetology', 'General physician', 'Paediatrics', 'Gynaecology'];
for (const [n, rep] of reps.entries()) {
  const add = (name, type, extra) => call(billing.t, 'POST', '/api/customers', { name, type, phone: phone(), city: rep.city, address: `${10 + random(90)} Main Road, ${rep.city}`, stateCode: ['Delhi', 'Delhi', 'Chandigarh', 'Mumbai', 'Pune', 'Ahmedabad'].indexOf(rep.city) < 2 ? '07' : rep.city === 'Chandigarh' ? '04' : rep.city === 'Ahmedabad' ? '24' : '27', drugLicense: `DL-${n}${phones}`, licenseExpiry: day(random(20) === 0 ? 20 : 200 + random(500)), territoryId: rep.unit, assignedRepId: rep.id, isActive: true, ...extra });
  await add(`${rep.city} Demo Distributors ${n + 1}`, 'STOCKIST', { creditLimit: 500000, contactPerson: `${pick(firstNames)} ${pick(lastNames)}` });
  const stockist = (await call(rep.t, 'GET', '/api/customers')).find((c) => c.type === 'STOCKIST'); rep.stockist = stockist.id;
  for (let i = 0; i < 9; i++) await add(`${pick(lastNames)} ${pick(['Medicos', 'Chemists', 'Pharmacy', 'Medical Store'])} ${n + 1}${i}`, i === 8 ? 'HOSPITAL' : 'PHARMACY', { creditLimit: 40000, suppliedById: stockist.id });
  rep.shops = (await call(rep.t, 'GET', '/api/customers')).filter((c) => c.type !== 'STOCKIST').map((c) => c.id);
  rep.doctors = [];
  for (let i = 0; i < 14; i++) {
    const d = await call(rep.t, 'POST', '/api/doctors', { name: `Dr. ${firstNames[(i + n) % 12]} ${lastNames[(i * 3 + n) % 8]}`, speciality: specialities[i % 5], qualification: i % 5 < 2 ? 'MD, DM' : 'MBBS, MD', registrationNumber: `DEMO${n}${String(i).padStart(2, '0')}`, council: 'Demo council', grade: 'ABC'[i % 3], phone: phone(), city: rep.city, address: `${i + 1} Clinic Street, ${rep.city}` });
    rep.doctors.push(d.id);
  }
  await call(rep.t, 'PUT', `/api/doctors/${rep.doctors[0]}/links`, [{ customerId: rep.shops[0], relation: 'NEARBY_PHARMACY' }]);
  await call(rep.t, 'POST', '/api/crm/leads', { company: `${pick(lastNames)} Nursing Home ${n + 1}`, contactPerson: `${pick(firstNames)} ${pick(lastNames)}`, phone: phone(), city: rep.city, interest: 'Rate list for 50 beds', source: 'Field visit', stage: n % 2 ? 'QUALIFIED' : 'NEW', expectedValue: 40000 + 10000 * n, expectedOn: day(20 + n) });
}

// ---- orders, deliveries, payments: demo-history.sql spreads them over three months ----
let count = 0;
for (let round = 0; round < 22; round++) for (const rep of reps) {
  const buyer = round % 5 === 2 ? rep.stockist : pick(rep.shops), big = round % 5 === 2;
  const items = [...new Set([pick(products), pick(products), pick(products)])].filter((p) => p.name !== 'Aropara 650').map((p) => ({ productId: p.id, quantity: big ? 60 + random(60) : 5 + random(20) }));
  if (!items.length) continue;
  const { id } = await call(rep.t, 'POST', '/api/orders', { kind: 'ORDER', customerId: buyer, items });
  if (round === 21) continue; // the newest wait for approval
  await decide(billing, 'ORDER', id);
  if (round === 20) continue; // approved, not delivered yet
  await call(billing.t, 'POST', `/api/orders/${id}/fulfil`, {});
  const { invoices } = await call(billing.t, 'GET', `/api/orders/${id}`);
  if (++count % 4) await call(billing.t, 'POST', `/api/invoices/${invoices[0].id}/payments`, { amount: count % 7 ? invoices[0].total : Math.round(invoices[0].total / 2), mode: pick(['UPI', 'BANK_TRANSFER', 'CASH']), reference: `DEMO-${count}` });
}
await call(reps[0].t, 'POST', '/api/orders', { kind: 'QUOTE', customerId: reps[0].shops[8], validUntil: day(15), items: [{ productId: products[0].id, quantity: 200 }, { productId: products[7].id, quantity: 100 }] });

// ---- monthly statements of the stockists ----
for (const rep of reps) {
  let opening = products.map(() => 200);
  for (let back = 3; back >= 1; back--) {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - back);
    const lines = products.slice(0, 6).map((p, i) => { const received = 80 + random(80), sold = 70 + random(90); const line = { productId: p.id, opening: opening[i], received, sold, closing: opening[i] + received - sold }; opening[i] = line.closing; return line; });
    await call(billing.t, 'PUT', '/api/distributors/statements', { customerId: rep.stockist, month: d.toLocaleDateString('en-CA').slice(0, 7), lines });
  }
}

// ---- samples, promotion, expenses, leave ----
const pdf = () => { const f = new FormData(); f.append('file', new Blob(['%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 200]>>endobj\ntrailer<</Root 1 0 R>>'], { type: 'application/pdf' }), 'demo.pdf'); return f; };
const material = await call(managers[0].t, 'POST', '/api/promo/materials', { title: 'Democard visual aid', kind: 'VISUAL_AID', productId: card.id, claimReference: 'Prescribing information, section 5.1', validUntil: day(180) });
await call(managers[0].t, 'POST', `/api/documents/MATERIAL/${material.id}`, pdf()); await call(managers[0].t, 'POST', `/api/promo/materials/${material.id}/submit`); await decide(quality, 'MATERIAL', material.id);
for (const [i, rep] of reps.entries()) {
  await call(rep.t, 'POST', '/api/samples', { productId: products[0].id, quantity: 30, purpose: 'New doctors of this month' });
  if (i < 4) { const [request] = await approvals(rep.boss, 'SAMPLE'); await decide(rep.boss, 'SAMPLE', request.id); await call(billing.t, 'POST', `/api/samples/${request.id}/dispatch`, { batchId: products[0].batch, reference: `Courier ${i + 1}` }); if (i < 3) await call(rep.t, 'POST', `/api/samples/${request.id}/received`); }
  for (let n = 1; n <= 3; n++) await call(rep.t, 'POST', '/api/claims/expenses', { day: day(-n), kind: 'TRAVEL', fromPlace: rep.city, toPlace: pick(['Sector 14', 'Civil Lines', 'Old town']), distanceKm: 20 + random(50) });
  if (i % 2) for (const e of await approvals(rep.boss, 'EXPENSE')) await decide(rep.boss, 'EXPENSE', e.id);
}
await call(reps[2].t, 'POST', '/api/claims/leaves', { kind: 'CASUAL', fromDay: day(6), toDay: day(7), reason: 'Family function' });

// ---- today in the field: the representatives have started; Ravi has no visit yet, so that visits can be shown live ----
const now = Date.now(), at = (minutes, lat, lng) => ({ at: now - minutes * 60000, lat, lng, accuracy: 15 });
const places = [[28.63, 77.28], [28.53, 77.21], [30.73, 76.78], [19.0, 72.83], [18.52, 73.85], [23.03, 72.58]];
if (new Date(now - 100 * 60000).getDate() === new Date(now).getDate()) for (const [i, rep] of reps.entries()) {
  if (i === 0) continue;
  const [lat, lng] = places[i];
  await call(rep.t, 'POST', '/api/field/day/start', at(95, lat, lng));
  for (let v = 0; v < 2 + (i % 2); v++) await call(rep.t, 'POST', '/api/field/visits', { clientId: randomUUID(), doctorId: rep.doctors[v], checkIn: at(85 - v * 25, lat + v / 500, lng), checkOut: at(72 - v * 25, lat + v / 500, lng), outcome: 'MET', notes: pick(['Wants the price list', 'Prescribes Democard, asked for the study', 'Short talk, come back next week']), products: [{ productId: products[v].id, response: pick(['POSITIVE', 'NEUTRAL']) }], followUpOn: day(5) });
  await call(rep.t, 'POST', '/api/field/rcpa', { day: day(0), customerId: rep.shops[1], doctorId: rep.doctors[0], feedback: 'Competitor gives a better margin', items: [{ productId: card.id, brand: card.name, quantity: 12, value: 1100 }, { productId: card.id, brand: 'Other brand', company: 'Other company', quantity: 20, value: 2100 }] });
} else console.log('Note: shortly after midnight, so there are no visits of today.');

// ---- website ----
await call(null, 'POST', '/api/inquiries', { type: 'CONTACT', consent: true, name: 'Demo visitor', email: 'visitor@demo.test', phone: phone(), subject: 'Franchise for Jaipur', message: 'Please send the terms for a franchise.' });
console.log(`Demo company ready. Everyone signs in with ${STAFF}: ${[owner, managers[0], reps[0], billing, quality, factory].map((p) => p.email).join(', ')}`);
