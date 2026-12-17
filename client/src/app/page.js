"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import HeroStrip from '../components/three/HeroStrip';
import Render, { renderFor } from '../components/three/Render';
import { Tilt } from '../components/site/PageHero';
import ConsentCheckbox from '../components/site/ConsentCheckbox';
import SiteFooter from '../components/site/SiteFooter';
import SiteHeader from '../components/site/SiteHeader';
import { useCategories } from '../components/site/SiteMenu';
import { useSettings } from '../hooks/useSettings';
import { fetchApi, submitInquiry } from '../utils/api';
import { parseList } from '../utils/content';

const Arrow = () => <span className="material-symbols-outlined text-xl leading-none" aria-hidden="true">arrow_forward</span>;
const plainText = (html) => (html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

const Hero = ({ settings, brand }) => {
  const track = useRef(null);
  const picture = settings.hero_image_url;
  return (
    <section ref={track} className={`bg-foil ${picture ? '' : 'lg:motion-safe:h-[190vh]'}`}>
      <div className={`${picture ? '' : 'lg:motion-safe:sticky lg:motion-safe:top-0'} lg:min-h-screen pt-16 overflow-clip flex items-center`}>
        <div className="w-full max-w-7xl mx-auto px-5 md:px-10 grid lg:grid-cols-[1fr_1.12fr] items-center">
          <div className="py-12 lg:py-16 relative z-10">
            <h1 className="title text-[clamp(2.9rem,5.4vw,5.4rem)] text-ink break-words">
              {settings.hero_title || 'Medicine, down to the last detail'}
              {settings.hero_title_2 && <span className="block text-secondary">{settings.hero_title_2}</span>}
            </h1>
            <p className="mt-7 max-w-lg text-lg text-muted leading-relaxed">
              {settings.hero_text || `${brand.name} supplies medicines and healthcare products you can rely on.`}
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link href="/products" className="btn">See our products <Arrow /></Link>
              <a href="#contact" className="btn-quiet">Contact us</a>
            </div>
          </div>
          <div className="lg:-ml-10 lg:w-[calc(100%+6rem)] max-lg:max-w-xl max-lg:mx-auto w-full max-lg:pb-8">
            {picture
              ? <Tilt><img src={picture} alt="" className="w-full max-h-[78vh] object-contain" /></Tilt>
              : <HeroStrip track={track} />}
          </div>
        </div>
      </div>
    </section>
  );
};

/** The product groups as one big strip: every group sits in its own cavity */
const Products = ({ categories }) => (
  <section id="products" className="scroll-mt-16 max-w-7xl mx-auto px-5 md:px-10 py-20 md:py-28">
    <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
      <h2 className="title text-4xl md:text-6xl text-ink max-w-2xl">Our products</h2>
      <Link href="/products" className="btn-quiet">All products <Arrow /></Link>
    </div>
    {categories.length === 0 ? <p className="text-muted">Our product range will be published here soon.</p> : (
      <div className="foil p-4 sm:p-8 lg:p-10">
        <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-8 gap-y-8">
          {categories.map((c, i) => (
            <li key={c.id}>
              <Link href={`/${c.slug}`} className="pop block text-center rounded-2xl">
                <span className="cavity mx-auto w-full max-w-56">
                  {c.icon ? <img src={c.icon} alt="" className="w-3/5 h-3/5 object-contain" /> : <Render name={renderFor(c.name, i)} className="w-[82%]" />}
                </span>
                <span className="mt-5 block title-sm text-lg md:text-xl text-ink">{c.name}</span>
                {c.headline && <span className="print mt-1 block text-sm text-muted line-clamp-2">{c.headline}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    )}
  </section>
);

const STEPS = [
  ['research', 'Research', 'The active ingredient and the right dose'],
  ['formulation', 'Formulation', 'Blended with the powders that hold it together'],
  ['press', 'Manufacturing', 'Pressed, filled or bottled in numbered batches'],
  ['quality', 'Quality control', 'Samples measured and tested before release'],
  ['packaging', 'Packaging', 'Sealed with batch number and expiry date'],
  ['distribution', 'Distribution', 'On to stockists, pharmacies and hospitals'],
];

const Journey = () => (
  <section id="journey" className="scroll-mt-16 bg-board border-y border-line overflow-hidden">
    <div className="max-w-7xl mx-auto px-5 md:px-10 pt-20 md:pt-28">
      <h2 className="title text-4xl md:text-6xl text-ink max-w-3xl">From the first gram to the pharmacy shelf</h2>
    </div>
    <ol className="max-w-7xl mx-auto px-5 md:px-10 pt-10 pb-20 flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-px-5 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible">
      {STEPS.map(([render, name, text], i) => (
        <li key={render} className="snap-start shrink-0 w-60 lg:w-auto">
          <Render name={render} className="w-full" />
          <div className="border-t-2 border-ink pt-4 mt-2">
            <h3 className="title-sm text-lg text-ink"><span className="text-secondary tabular-nums">{i + 1}</span> {name}</h3>
            <p className="print mt-1 text-[0.95rem] text-muted leading-snug">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  </section>
);

const Manufacturing = ({ certifications }) => (
  <section id="manufacturing" className="scroll-mt-16 bg-night text-white overflow-hidden relative">
    <div className="max-w-7xl mx-auto px-5 md:px-10 pt-20 md:pt-28 pb-[82vw] md:pb-[46vw] relative z-10">
      <h2 className="title text-4xl md:text-6xl max-w-2xl">Every strip belongs to a batch</h2>
      <div className="mt-7 space-y-7 max-w-md">
        <p className="text-lg leading-relaxed text-white/80">
          Materials wait in quarantine until they are approved. A second person releases each batch. The number on the pack leads back to every lot that went into it.
        </p>
        {certifications.length > 0 && (
          <ul className="flex flex-wrap gap-x-8 gap-y-4">
            {certifications.map((c, i) => (
              <li key={i} className="border-l-2 border-white/40 pl-3"><strong className="block">{c.name}</strong>{c.number && <span className="print text-white/70">Certificate {c.number}</span>}</li>
            ))}
          </ul>
        )}
        <Link href="/about" className="btn-quiet">About our production <Arrow /></Link>
      </div>
    </div>
    {/* The belt runs across the whole width; the space above it belongs to the text */}
    <Render name="line" className="absolute! bottom-0 right-0 w-[165%] md:w-full" style={{ maskImage: 'linear-gradient(to bottom, transparent, black 26%)' }} />
  </section>
);

const Research = () => (
  <section id="rd" className="scroll-mt-16 max-w-7xl mx-auto px-5 md:px-10 py-20 md:py-28 grid lg:grid-cols-[1.1fr_1fr] gap-10 items-center">
    <Tilt><Render name="founders" className="w-full" /></Tilt>
    <div>
      <h2 className="title text-4xl md:text-5xl text-ink">Better formulas start small</h2>
      <p className="mt-6 text-lg text-muted leading-relaxed max-w-lg">
        Our development work goes into how a medicine is taken: a tablet that is easier to swallow, a syrup that is easier to measure, a strip that keeps longer.
      </p>
      <Link href="/about" className="btn-quiet mt-8">More about us <Arrow /></Link>
    </div>
  </section>
);

const REASONS = [
  ['Quality first', 'Products are checked before they leave, and we answer when you ask about one.'],
  ['Fair prices', 'Medicines that families can afford for as long as they need them.'],
  ['Steady supply', 'Stockists and pharmacies get what they ordered, when they need it.'],
  ['Straight answers', 'A question about a product or a side effect reaches a person.'],
];

const Reasons = ({ brand }) => (
  <section id="why-choose" className="bg-foil">
    <div className="max-w-7xl mx-auto px-5 md:px-10 py-20 md:py-28 grid lg:grid-cols-[1fr_1.25fr] gap-x-16 gap-y-10">
      <div>
        <h2 className="title text-4xl md:text-5xl text-ink">Why people work with {brand.short}</h2>
        <Tilt className="mt-8 max-w-md"><Render name="clipboard" className="w-4/5 mx-auto" /></Tilt>
      </div>
      <dl className="self-center divide-y divide-[#B9C3CC] border-y border-[#B9C3CC]">
        {REASONS.map(([name, text]) => (
          <div key={name} className="py-7 grid sm:grid-cols-[13rem_1fr] gap-x-8 gap-y-2">
            <dt className="title-sm text-2xl text-ink">{name}</dt>
            <dd className="text-lg text-muted leading-relaxed">{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

const NewsAndCareers = ({ news, brand }) => (
  <section className="max-w-7xl mx-auto px-5 md:px-10 py-20 md:py-28 grid lg:grid-cols-[1.35fr_1fr] gap-12">
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <h2 className="title text-4xl md:text-5xl text-ink">News from {brand.short}</h2>
        <Link href="/blogs" className="font-semibold text-secondary hover:underline">All articles</Link>
      </div>
      {news.length === 0 ? <p className="text-muted border-t border-line pt-6">Our news and announcements will appear here.</p> : (
        <ul className="divide-y divide-line border-y border-line">
          {news.map((n) => (
            <li key={n.id}>
              <Link href={`/blogs/${n.slug}`} className="group py-6 flex gap-6 items-start">
                {n.imageUrl && <img src={n.imageUrl} alt="" loading="lazy" className="w-28 h-20 md:w-40 md:h-28 object-cover rounded-xl shrink-0" />}
                <span>
                  <time className="print text-sm text-muted">{new Date(n.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</time>
                  <strong className="title-sm block text-xl text-ink group-hover:underline mt-1">{n.title}</strong>
                  <span className="block mt-1 text-muted line-clamp-2">{n.shortDescription}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
    <div id="careers" className="scroll-mt-20 board overflow-hidden flex flex-col">
      <Render name="careers" className="w-52 mx-auto" />
      <div className="p-8 pt-4">
        <h2 className="title-sm text-3xl text-ink">There is room on the team</h2>
        <p className="mt-3 text-muted leading-relaxed">In the laboratory, in production, in the field and in the office.</p>
        <Link href="/careers" className="btn mt-6">Open positions <Arrow /></Link>
      </div>
    </div>
  </section>
);

const Contact = ({ settings, product, setProduct }) => {
  const [state, setState] = useState({ status: 'idle', text: '' });
  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget, data = new FormData(form);
    setState({ status: 'sending', text: '' });
    const result = await submitInquiry({
      type: 'CONTACT', subject: data.get('productName') ? `Product Inquiry: ${data.get('productName')}` : 'General Inquiry',
      name: data.get('name') || '', email: data.get('email') || '', phone: data.get('phone') || '', message: data.get('message') || '', consent: data.get('consent') === 'on',
    });
    setState(result.ok ? { status: 'done', text: 'Your message has been sent successfully! We will get back to you soon.' } : { status: 'error', text: result.error });
    if (result.ok) { form.reset(); setProduct(''); }
  };
  const details = [
    ['Address', settings.office_address],
    ['E-mail', settings.contact_email, `mailto:${settings.contact_email}`],
    ['Phone', settings.contact_phone, `tel:${(settings.contact_phone || '').replace(/[^+\d]/g, '')}`],
  ].filter(([, value]) => value);
  return (
    <section id="contact" className="scroll-mt-16 bg-foil">
      <div className="max-w-7xl mx-auto px-5 md:px-10 py-20 md:py-28 grid lg:grid-cols-[1fr_1.15fr] gap-12">
        <div>
          <h2 className="title text-4xl md:text-6xl text-ink">Write to us</h2>
          <p className="mt-5 text-lg text-muted max-w-md leading-relaxed">Questions about a medicine, an order or a partnership.</p>
          <dl className="mt-10 space-y-5">
            {details.map(([name, value, href]) => (
              <div key={name} className="border-l-2 border-ink pl-4">
                <dt className="print text-sm text-muted">{name}</dt>
                <dd className="text-lg font-semibold text-ink whitespace-pre-line break-words">{href ? <a href={href} className="hover:underline">{value}</a> : value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <form onSubmit={submit} className="board p-6 md:p-10 space-y-4">
          {state.text && <p role="status" className={`p-4 rounded-xl text-sm font-semibold ${state.status === 'done' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>{state.text}</p>}
          <div className="grid sm:grid-cols-2 gap-4">
            <input name="name" required maxLength={200} aria-label="Your name" autoComplete="name" placeholder="Your name" className="field" />
            <input name="email" type="email" required maxLength={200} aria-label="Your e-mail" autoComplete="email" placeholder="Your e-mail" className="field" />
            <input name="phone" type="tel" maxLength={30} aria-label="Phone (optional)" autoComplete="tel" placeholder="Phone (optional)" className="field" />
            <input name="productName" maxLength={200} aria-label="Product (optional)" placeholder="Product (optional)" className="field" value={product} onChange={(e) => setProduct(e.target.value)} />
          </div>
          <textarea name="message" required rows={5} maxLength={3000} aria-label="Message" placeholder="How can we help?" className="field" />
          <ConsentCheckbox />
          <button className="btn w-full" disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Sending...' : 'Send message'}</button>
        </form>
      </div>
    </section>
  );
};

export default function Home() {
  const { settings, brand, isManufacturer } = useSettings();
  const categories = useCategories();
  const [news, setNews] = useState([]);
  const [product, setProduct] = useState('');
  const stats = parseList(settings.home_stats), partners = parseList(settings.partners), certifications = parseList(settings.certifications);
  const about = plainText(settings.about_company_details) || `${brand.name} supplies medicines and healthcare products.`;

  useEffect(() => {
    fetchApi('/api/blogs')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setNews(Array.isArray(data) ? data.slice(0, 3) : []))
      .catch(() => {});
    // Product pages link here with ?product=Name
    const requested = new URLSearchParams(window.location.search).get('product');
    if (requested) Promise.resolve().then(() => setProduct(requested));
  }, []);

  return (
    <div className="min-h-screen bg-background text-ink">
      <SiteHeader />
      <main>
        <Hero settings={settings} brand={brand} />

        {/* Company figures, from Admin > Settings */}
        {stats.length > 0 && (
          <section className="bg-board border-y border-line">
            <dl className="max-w-7xl mx-auto px-5 md:px-10 grid grid-cols-2 md:grid-cols-4 divide-x divide-line">
              {stats.map((s, i) => (
                <div key={i} className="flex flex-col-reverse py-10 px-5 first:pl-0">
                  <dt className="print text-muted">{s.label}</dt>
                  <dd className="title text-4xl md:text-5xl text-ink">{s.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section id="about" className="scroll-mt-16 max-w-7xl mx-auto px-5 md:px-10 pt-20 md:pt-28 grid lg:grid-cols-[1.2fr_1fr] gap-10 items-center">
          <div>
            <h2 className="title text-4xl md:text-6xl text-ink break-words">{brand.name}</h2>
            <p className="mt-6 text-xl text-muted leading-relaxed max-w-2xl">{about.length > 420 ? `${about.slice(0, 420).replace(/\s+\S*$/, '')}...` : about}</p>
            <Link href="/about" className="btn-quiet mt-8">More about us <Arrow /></Link>
          </div>
          <Tilt className="max-w-md w-full justify-self-center"><Render name="carton" /></Tilt>
        </section>

        <Products categories={categories} />
        {isManufacturer && <Journey />}
        {isManufacturer && <Manufacturing certifications={certifications} />}
        {isManufacturer && <Research />}
        <Reasons brand={brand} />

        {partners.length > 0 && (
          <section className="max-w-7xl mx-auto px-5 md:px-10 pt-20">
            <h2 className="title text-3xl md:text-4xl text-ink mb-8">Our partners</h2>
            <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {partners.map((p, i) => (
                <li key={i} className="board min-h-24 p-5 grid place-items-center text-center font-semibold">{p.image ? <img src={p.image} alt={p.name} className="max-h-14 w-auto object-contain" /> : p.name}</li>
              ))}
            </ul>
          </section>
        )}

        <NewsAndCareers news={news} brand={brand} />
        <Contact settings={settings} product={product} setProduct={setProduct} />
      </main>
      <SiteFooter />
    </div>
  );
}
