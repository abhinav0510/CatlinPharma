"use client";

import { useEffect, useState } from 'react';
import ConsentCheckbox from '../../../components/site/ConsentCheckbox';
import { fetchApi, submitInquiry } from '../../../utils/api';

const PAGE_SIZE = 12;
const controlCls = 'w-full px-4 py-3 bg-white border border-[#CBD5E1] focus:border-accent rounded-xl text-sm outline-none';

const unique = (list) => [...new Set(list)].sort();

const DealerCard = ({ dealer }) => (
  <article className="bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col gap-3">
    <div>
      <h3 className="text-lg font-extrabold text-[#10243F] leading-snug">{dealer.name}</h3>
      <p className="text-sm font-semibold text-[#138A84]">{dealer.city}, {dealer.state}</p>
    </div>
    <dl className="text-xs text-[#526780] space-y-1.5">
      {dealer.address && <div>{dealer.address}</div>}
      {dealer.contactPerson && <div><dt className="inline font-bold">Contact: </dt><dd className="inline">{dealer.contactPerson}</dd></div>}
      {dealer.licenseNumber && <div><dt className="inline font-bold">Drug licence: </dt><dd className="inline">{dealer.licenseNumber}</dd></div>}
      {dealer.gstin && <div><dt className="inline font-bold">GSTIN: </dt><dd className="inline">{dealer.gstin}</dd></div>}
    </dl>
    <div className="flex flex-wrap gap-2 mt-auto pt-2">
      {dealer.phone && (
        <a href={`tel:${dealer.phone.replace(/[^+\d]/g, '')}`} className="inline-flex items-center gap-1.5 bg-accent-50 text-[#10243F] hover:bg-[#DFF5F0] px-4 py-2 rounded-full text-xs font-bold">
          <span className="material-symbols-outlined text-sm">call</span>{dealer.phone}
        </a>
      )}
      {dealer.email && (
        <a href={`mailto:${dealer.email}`} className="inline-flex items-center gap-1.5 bg-accent-50 text-[#10243F] hover:bg-[#DFF5F0] px-4 py-2 rounded-full text-xs font-bold break-all">
          <span className="material-symbols-outlined text-sm">mail</span>E-mail
        </a>
      )}
    </div>
  </article>
);

const ApplicationForm = () => {
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setStatus('sending');
    setError('');
    const result = await submitInquiry({
      type: 'DEALER',
      name: data.get('name'),
      email: data.get('email'),
      phone: data.get('phone'),
      subject: `Dealership: ${data.get('business')}`,
      additionalInfo: [data.get('location'), data.get('licence') && `Drug licence: ${data.get('licence')}`].filter(Boolean).join(' | '),
      message: data.get('message') || `${data.get('business')} from ${data.get('location')} would like to become a dealer.`,
      consent: data.get('consent') === 'on',
    });
    setStatus(result.ok ? 'done' : 'idle');
    if (!result.ok) setError(result.error);
  };

  if (status === 'done') {
    return (
      <div role="status" className="bg-green-50 border border-green-200 text-green-800 rounded-3xl p-8">
        <h3 className="font-bold text-lg mb-1">Application received</h3>
        <p className="text-sm">Thank you. Our partnership team will contact you.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-[#E2E8F0] p-6 md:p-8 space-y-4 shadow-xs">
      <div className="grid sm:grid-cols-2 gap-4">
        <input name="business" required maxLength={200} aria-label="Business name" placeholder="Business / agency name *" className={controlCls} />
        <input name="name" required maxLength={200} aria-label="Contact person" placeholder="Contact person *" className={controlCls} />
        <input name="phone" type="tel" required maxLength={30} aria-label="Phone" placeholder="Phone *" className={controlCls} />
        <input name="email" type="email" required maxLength={200} aria-label="E-mail" placeholder="E-mail *" className={controlCls} />
        <input name="location" required maxLength={120} aria-label="City and state" placeholder="City, state *" className={controlCls} />
        <input name="licence" maxLength={80} aria-label="Drug licence number" placeholder="Drug licence no. (if any)" className={controlCls} />
      </div>
      <textarea name="message" rows={3} maxLength={3000} aria-label="Message" placeholder="Area you cover, products you are interested in..." className={controlCls} />
      <ConsentCheckbox />
      {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}
      <button disabled={status === 'sending'} className="bg-secondary hover:bg-secondary-dark disabled:opacity-50 text-white font-bold px-7 py-3 rounded-full text-sm">
        {status === 'sending' ? 'Sending...' : 'Submit application'}
      </button>
    </form>
  );
};

export default function DealerNetworkPage() {
  const [dealers, setDealers] = useState([]);
  const [status, setStatus] = useState('loading');
  const [search, setSearch] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('name');
  const [shown, setShown] = useState(PAGE_SIZE);

  useEffect(() => {
    fetchApi('/api/dealers')
      .then((res) => {
        if (!res.ok) throw new Error('failed');
        return res.json();
      })
      .then((data) => {
        setDealers(data.filter((d) => d.isActive));
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const query = search.trim().toLowerCase();
  const filtered = dealers
    .filter((d) => (!state || d.state === state) && (!city || d.city === city))
    .filter((d) => !query || [d.name, d.city, d.state, d.address].some((v) => v?.toLowerCase().includes(query)))
    .sort((a, b) => (a[sort] || '').localeCompare(b[sort] || ''));
  const filtering = Boolean(query || state || city);

  return (
    <main className="max-w-7xl mx-auto px-6 pt-28 pb-16 space-y-12">
      <section className="rounded-[2rem] bg-gradient-to-br from-[#F8FCFD] via-[#E7F4FB] to-[#DFF5F0] border border-accent/20 px-6 md:px-14 py-12">
        <h1 className="text-4xl md:text-5xl font-extrabold text-[#10243F] leading-tight">Our dealer network</h1>
        <p className="mt-4 max-w-xl text-sm md:text-base text-[#526780] leading-relaxed">
          Find an authorised dealer near you, or apply to distribute our products in your area.
        </p>
        <a href="#apply" className="inline-block mt-6 bg-secondary hover:bg-secondary-dark text-white font-bold px-7 py-3 rounded-full text-sm">Become a dealer</a>
      </section>

      {status === 'loading' && <p className="text-center text-sm text-[#64748B] py-10">Loading dealers...</p>}
      {status === 'error' && <p role="alert" className="text-center text-sm text-red-600 py-10">The dealer list could not be loaded. Please try again later.</p>}
      {status === 'ready' && dealers.length === 0 && (
        <p className="text-center text-sm text-[#64748B] py-10">Our dealer list will be published here soon. Contact us to find a supplier near you.</p>
      )}

      {dealers.length > 0 && (
        <section className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input value={search} onChange={(e) => { setSearch(e.target.value); setShown(PAGE_SIZE); }} placeholder="Search name, city or address" aria-label="Search dealers" className={controlCls} />
            <select value={state} onChange={(e) => { setState(e.target.value); setCity(''); setShown(PAGE_SIZE); }} aria-label="State" className={controlCls}>
              <option value="">All states</option>
              {unique(dealers.map((d) => d.state)).map((s) => <option key={s}>{s}</option>)}
            </select>
            <select value={city} onChange={(e) => { setCity(e.target.value); setShown(PAGE_SIZE); }} aria-label="City" className={controlCls}>
              <option value="">All cities</option>
              {unique(dealers.filter((d) => !state || d.state === state).map((d) => d.city)).map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by" className={controlCls}>
              <option value="name">Sort by name</option>
              <option value="city">Sort by city</option>
            </select>
          </div>
          <div className="flex items-center justify-between text-sm text-[#526780]">
            <p>{filtered.length} dealer{filtered.length === 1 ? '' : 's'}</p>
            {filtering && <button onClick={() => { setSearch(''); setState(''); setCity(''); }} className="font-bold text-secondary hover:underline">Clear filters</button>}
          </div>
          {filtered.length === 0
            ? <p className="text-center text-sm text-[#64748B] py-10">No dealer matches these filters.</p>
            : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{filtered.slice(0, shown).map((d) => <DealerCard key={d.id} dealer={d} />)}</div>}
          {shown < filtered.length && (
            <div className="text-center">
              <button onClick={() => setShown(shown + PAGE_SIZE)} className="border border-secondary text-secondary font-bold px-7 py-3 rounded-full text-sm hover:bg-brand-50">Show more</button>
            </div>
          )}
        </section>
      )}

      <section id="apply" className="grid lg:grid-cols-2 gap-8 items-start scroll-mt-24">
        <div>
          <h2 className="text-3xl font-extrabold text-[#10243F]">Become a dealer</h2>
          <p className="mt-3 text-sm text-[#526780] leading-relaxed max-w-md">
            Tell us about your business and the area you serve. A valid drug licence is needed to distribute medicines.
          </p>
        </div>
        <ApplicationForm />
      </section>
    </main>
  );
}
