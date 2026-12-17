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

/** A field of the brand colour and one pale tablet, so large that the page cuts it. The strip closes on it while the visitor scrolls. */
const Hero = ({ settings, brand }) => {
  const track = useRef(null);
  const picture = settings.hero_image_url;
  return (
    <section ref={track} className={`on-colour bg-brand text-on-brand ${picture ? '' : 'lg:motion-safe:h-[190vh]'}`}>
      <div className={`${picture ? '' : 'lg:motion-safe:sticky lg:motion-safe:top-0'} relative lg:h-screen lg:min-h-[40rem] pt-18 overflow-clip`}>
        <span aria-hidden="true" className="absolute bg-foil-deep rounded-full aspect-square w-[165vw] left-1/2 -translate-x-1/2 -bottom-[72vw] lg:w-[max(74vw,125vh)] lg:translate-x-0 lg:left-[43vw] lg:bottom-auto lg:top-[4vh]" />
        <div className="relative h-full max-w-[90rem] mx-auto px-5 md:px-10 grid lg:grid-cols-[1fr_1.1fr] items-center">
          <div className="pt-12 lg:py-10 relative z-10 lg:self-end lg:pb-[9vh]">
            <h1 className="title text-[clamp(3.4rem,7vw,8rem)] break-words">
              {settings.hero_title || 'Medicine, down to the last detail'}
              {settings.hero_title_2 && <span className="block">{settings.hero_title_2}</span>}
            </h1>
            <p className="mt-7 max-w-sm text-lg md:text-xl leading-relaxed">
              {settings.hero_text || `${brand.name} supplies medicines and healthcare products you can rely on.`}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/products" className="btn">See our products <Arrow /></Link>
              <a href="#contact" className="btn-quiet">Contact us</a>
            </div>
          </div>
          <div className="w-full max-lg:max-w-xl max-lg:mx-auto max-lg:pt-10 max-lg:pb-6 lg:w-[min(56vw,88vh)] lg:justify-self-center text-ink">
            {picture
              ? <Tilt><img src={picture} alt="" className="w-full max-h-[74vh] object-contain" /></Tilt>
              : <HeroStrip track={track} />}
          </div>
        </div>
      </div>
    </section>
  );
};

const About = ({ text, brand, stats }) => {
  const own = text.startsWith(brand.name); // "Catlin makes ..." needs no second "Catlin" in front of it
  const size = text.length > 220 ? 'text-2xl md:text-4xl' : 'text-4xl md:text-6xl';
  return (
    <section id="about" className="scroll-mt-18 max-w-[90rem] mx-auto px-5 md:px-10 py-24 md:py-40">
      <div className={`title-sm ${size} lg:max-w-[82%] leading-[1.12]! text-pretty!`}>
        <h2 className={own ? 'inline text-secondary' : 'text-secondary mb-2'}>{brand.name}</h2>{' '}
        <p className={own ? 'inline' : ''}>{own ? text.slice(brand.name.length).trim() : text}</p>
      </div>
      <Link href="/about" className="btn-quiet mt-10">More about us <Arrow /></Link>
      {/* Company figures, from Admin > Settings */}
      {stats.length > 0 && (
        <dl className="mt-20 md:mt-28 flex flex-wrap gap-x-[7vw] gap-y-10">
          {stats.map((s, i) => (
            <div key={i} className="flex flex-col-reverse">
              <dt className="mt-2 text-muted">{s.label}</dt>
              <dd className="title text-6xl md:text-8xl text-secondary">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
};

const GroupPicture = ({ group, position, className }) => (group.icon
  ? <img src={group.icon} alt="" className={`object-contain ${className}`} />
  : <Render name={renderFor(group.name, position)} className={className} />);

/** The product groups as a large index. On a wide screen one capsule shows the group that the visitor points at. */
const Products = ({ categories }) => {
  const [active, setActive] = useState(0);
  const groups = categories.slice(0, 10), current = groups[active] || groups[0];
  return (
    <section id="products" className="scroll-mt-18 bg-foil">
      <div className="max-w-[90rem] mx-auto px-5 md:px-10 py-20 md:py-28 grid lg:grid-cols-[1fr_26rem] xl:grid-cols-[1fr_30rem] gap-x-16 items-center">
        <div>
          <h2 className="text-xl md:text-2xl font-medium text-muted mb-8">Our products</h2>
          {groups.length === 0 ? <p className="title-sm text-3xl">Our product range will be published here soon.</p> : (
            <ul>
              {groups.map((c, i) => (
                <li key={c.id}>
                  <Link href={`/${c.slug}`} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)}
                    className={`flex items-center gap-5 py-2 lg:py-1 transition-[color,translate] duration-300 ${i === active ? 'lg:text-ink lg:translate-x-5' : 'lg:text-secondary/60'}`}>
                    <span className="disc lg:hidden w-20 shrink-0 bg-white overflow-hidden"><GroupPicture group={c} position={i} className="w-[84%] h-[84%]" /></span>
                    <span className={`title leading-[1.05]! ${groups.length > 6 ? 'text-4xl sm:text-5xl xl:text-7xl' : 'text-4xl sm:text-6xl xl:text-7xl'}`}>{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/products" className="btn mt-10">All products <Arrow /></Link>
        </div>
        {current && (
          <div className="max-lg:hidden sticky top-28 aspect-[0.56] max-h-[80vh] justify-self-end w-full rounded-full overflow-hidden bg-[linear-gradient(to_bottom,white_50%,var(--color-foil-deep)_50%)] grid place-items-center" aria-hidden="true">
            <div key={current.id} className="drop w-[108%] px-2"><GroupPicture group={current} position={active} className="w-full" /></div>
            {current.headline && <p className="absolute bottom-[13%] inset-x-20 text-center leading-snug line-clamp-3">{current.headline}</p>}
          </div>
        )}
      </div>
    </section>
  );
};

const STEPS = [
  ['research', 'Research', 'The active ingredient and the right dose'],
  ['formulation', 'Formulation', 'Blended with the powders that hold it together'],
  ['press', 'Manufacturing', 'Pressed, filled or bottled in numbered batches'],
  ['quality', 'Quality control', 'Samples measured and tested before release'],
  ['packaging', 'Packaging', 'Sealed with batch number and expiry date'],
  ['distribution', 'Distribution', 'On to stockists, pharmacies and hospitals'],
];

/* Where each step lies on the belt of the wide layout: middle of the object, in percent of the drawing */
const PLACES = [[14, 22], [46, 22], [78, 22], [78, 71], [46, 71], [14, 71]];

/** One belt that turns once. On a phone it runs straight down. */
const Journey = () => (
  <section id="journey" className="scroll-mt-18 overflow-hidden">
    <div className="max-w-[90rem] mx-auto px-5 md:px-10 py-20 md:py-32">
      <h2 className="title text-5xl md:text-8xl max-w-5xl">From the first gram to the pharmacy shelf</h2>
      <ol className="relative mt-14 lg:mt-20 max-lg:space-y-8 lg:aspect-[1200/960]">
        <span aria-hidden="true" className="lg:hidden absolute left-7 -top-6 -bottom-40 w-20 rounded-full bg-foil" />
        <svg aria-hidden="true" viewBox="0 0 1200 960" className="max-lg:hidden absolute inset-0 w-full h-full overflow-visible" fill="none" stroke="var(--color-foil)" strokeWidth="150">
          <path d="M-900 211 H918 A235.5 235.5 0 0 1 918 682 H-900" />
        </svg>
        {STEPS.map(([render, name, text], i) => (
          <li key={render} style={{ '--x': `${PLACES[i][0]}%`, '--y': `${PLACES[i][1]}%` }}
            className="relative flex items-center gap-5 lg:block lg:absolute lg:w-[25%] lg:left-(--x) lg:top-(--y) lg:-translate-x-1/2">
            <Render name={render} className="soft w-34 shrink-0 lg:w-full lg:-mt-[50%]" />
            <div className="lg:pl-5 lg:-mt-2">
              <h3 className="title-sm text-2xl md:text-3xl"><span className="text-secondary tabular-nums">{i + 1}</span> {name}</h3>
              <p className="mt-1.5 text-muted leading-snug max-w-60">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

const Manufacturing = ({ certifications }) => (
  <section id="manufacturing" className="scroll-mt-18 bg-night text-white overflow-hidden relative rounded-tr-[38vw] lg:rounded-tr-[26vw]">
    <div className="max-w-[90rem] mx-auto px-5 md:px-10 pt-24 md:pt-32 pb-[82vw] md:pb-[40vw] relative z-10">
      <h2 className="title text-5xl md:text-8xl max-w-[75%] lg:max-w-4xl">Every strip belongs to a batch</h2>
      <div className="mt-8 space-y-8 max-w-md">
        <p className="text-lg leading-relaxed text-white/85">
          Materials wait in quarantine until they are approved. A second person releases each batch. The number on the pack leads back to every lot that went into it.
        </p>
        {certifications.length > 0 && (
          <ul className="flex flex-wrap gap-x-8 gap-y-4">
            {certifications.map((c, i) => (
              <li key={i}><strong className="title-sm block text-xl">{c.name}</strong>{c.number && <span className="print text-white/75">Certificate {c.number}</span>}</li>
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
  <section id="rd" className="scroll-mt-18 pt-20 md:pt-32 grid lg:grid-cols-[58vw_1fr] gap-x-16 gap-y-12 items-center overflow-hidden">
    <div className="bg-foil rounded-r-full mr-8 lg:mr-0 lg:h-[34vw] flex items-center">
      <Tilt className="w-[96%] lg:w-[84%] lg:ml-[7%] max-lg:py-6"><Render name="founders" /></Tilt>
    </div>
    <div className="px-5 md:px-10 lg:pl-0">
      <h2 className="title text-5xl xl:text-7xl">Better formulas start small</h2>
      <p className="mt-6 text-lg text-muted leading-relaxed max-w-md">
        Our development work goes into how a medicine is taken: a tablet that is easier to swallow, a syrup that is easier to measure, a strip that keeps longer.
      </p>
      <Link href="/about" className="btn-quiet mt-8">More about us <Arrow /></Link>
    </div>
  </section>
);

const REASONS = [
  ['Quality first', 'Products are checked before they leave, and we answer when you ask about one.', 'bg-brand-100 lg:mt-20'],
  ['Fair prices', 'Medicines that families can afford for as long as they need them.', 'bg-accent-200 max-sm:ml-auto'],
  ['Steady supply', 'Stockists and pharmacies get what they ordered, when they need it.', 'bg-brand-200 lg:mt-28'],
  ['Straight answers', 'A question about a product or a side effect reaches a person.', 'bg-foil-deep max-sm:ml-auto lg:mt-6'],
];

/** Four tablets that lie partly over each other; where two meet, their colours mix */
const Reasons = ({ brand }) => (
  <section id="why-choose" className="overflow-hidden">
    <div className="max-w-[90rem] mx-auto px-5 md:px-10 py-20 md:py-32">
      <h2 className="title text-5xl md:text-8xl max-w-4xl">Why people work with {brand.short}</h2>
      <ul className="mt-12 lg:mt-0 grid sm:grid-cols-2 lg:grid-cols-4 lg:pr-8 max-sm:gap-0 isolate">
        {REASONS.map(([name, text, look]) => (
          <li key={name} className={`disc mix-blend-multiply content-center text-center w-[82%] -mb-10 sm:w-[106%] sm:mb-0 lg:w-[110%] px-[13%] ${look}`}>
            <h3 className="title-sm text-2xl xl:text-3xl">{name}</h3>
            <p className="mt-3 leading-snug">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const News = ({ news, brand }) => (
  <section className="max-w-[90rem] mx-auto px-5 md:px-10 pb-20 md:pb-32">
    <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
      <h2 className="title text-5xl md:text-8xl">News from {brand.short}</h2>
      <Link href="/blogs" className="btn-quiet">All articles</Link>
    </div>
    <ul className="divide-y divide-line">
      {news.map((n) => (
        <li key={n.id}>
          <Link href={`/blogs/${n.slug}`} className="group py-8 grid md:grid-cols-[9rem_1fr_16rem] gap-x-10 gap-y-3 items-center">
            <time className="text-muted">{new Date(n.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</time>
            <span>
              <strong className="title-sm block text-3xl md:text-4xl group-hover:text-secondary transition-colors">{n.title}</strong>
              <span className="block mt-2 text-muted line-clamp-2 max-w-2xl">{n.shortDescription}</span>
            </span>
            {n.imageUrl && <img src={n.imageUrl} alt="" loading="lazy" className="w-full h-32 object-cover rounded-full max-md:row-start-1" />}
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

/** A capsule with two halves: the badge and the invitation */
const Careers = () => (
  <section id="careers" className="scroll-mt-24 max-w-[90rem] mx-auto px-5 md:px-10 pb-20 md:pb-32">
    <div className="rounded-[50vw] overflow-hidden grid lg:grid-cols-2 bg-foil lg:h-[26rem]">
      <div className="bg-foil-deep grid justify-items-center items-start overflow-hidden max-lg:pb-8"><Render name="careers" className="w-64 lg:w-80" /></div>
      <div className="px-10 pt-10 pb-28 lg:py-0 lg:pl-16 lg:pr-28 self-center max-lg:text-center">
        <h2 className="title text-4xl md:text-6xl">There is room on the team</h2>
        <p className="mt-4 text-lg text-muted">In the laboratory, in production, in the field and in the office.</p>
        <Link href="/careers" className="btn mt-7">Open positions <Arrow /></Link>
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
    <section id="contact" className="scroll-mt-18 on-colour bg-brand text-on-brand">
      <div className="max-w-[90rem] mx-auto px-5 md:px-10 py-20 md:py-32 grid lg:grid-cols-2 gap-x-20 gap-y-14">
        <div className="flex flex-col">
          <h2 className="title text-6xl md:text-9xl">Write to us</h2>
          <p className="mt-6 mb-14 text-xl max-w-md leading-relaxed">Questions about a medicine, an order or a partnership.</p>
          <dl className="mt-auto space-y-5">
            {details.map(([name, value, href]) => (
              <div key={name}>
                <dt className="text-sm">{name}</dt>
                <dd className="title-sm text-2xl whitespace-pre-line break-words">{href ? <a href={href} className="hover:underline">{value}</a> : value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <form onSubmit={submit} className="space-y-6">
          {state.text && <p role="status" className={`p-4 rounded-xl text-sm font-semibold ${state.status === 'done' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>{state.text}</p>}
          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-6">
            <input name="name" required maxLength={200} aria-label="Your name" autoComplete="name" placeholder="Your name" className="field" />
            <input name="email" type="email" required maxLength={200} aria-label="Your e-mail" autoComplete="email" placeholder="Your e-mail" className="field" />
            <input name="phone" type="tel" maxLength={30} aria-label="Phone (optional)" autoComplete="tel" placeholder="Phone (optional)" className="field" />
            <input name="productName" maxLength={200} aria-label="Product (optional)" placeholder="Product (optional)" className="field" value={product} onChange={(e) => setProduct(e.target.value)} />
          </div>
          <textarea name="message" required rows={4} maxLength={3000} aria-label="Message" placeholder="How can we help?" className="field" />
          <ConsentCheckbox />
          <button className="btn" disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Sending...' : 'Send message'}</button>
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
    <div className="min-h-screen">
      <SiteHeader />
      <main>
        <Hero settings={settings} brand={brand} />

        <About text={about.length > 420 ? `${about.slice(0, 420).replace(/\s+\S*$/, '')}...` : about} brand={brand} stats={stats} />
        <Products categories={categories} />
        {isManufacturer && <Journey />}
        {isManufacturer && <Manufacturing certifications={certifications} />}
        {isManufacturer && <Research />}
        <Reasons brand={brand} />

        {partners.length > 0 && (
          <section className="max-w-[90rem] mx-auto px-5 md:px-10 pb-20 md:pb-32">
            <h2 className="title text-5xl md:text-6xl mb-10">Our partners</h2>
            <ul className="flex flex-wrap items-center gap-x-14 gap-y-8">
              {partners.map((p, i) => (
                <li key={i} className="title-sm text-2xl text-muted">{p.image ? <img src={p.image} alt={p.name} className="max-h-16 w-auto object-contain" /> : p.name}</li>
              ))}
            </ul>
          </section>
        )}

        {news.length > 0 && <News news={news} brand={brand} />}
        <Careers />
        <Contact settings={settings} product={product} setProduct={setProduct} />
      </main>
      <SiteFooter />
    </div>
  );
}
