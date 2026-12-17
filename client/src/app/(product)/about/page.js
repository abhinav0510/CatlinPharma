"use client";

import Link from 'next/link';
import PageHero from '../../../components/site/PageHero';
import { useSettings } from '../../../hooks/useSettings';

/** Text from the admin editor, with or without formatting */
const Text = ({ content, className = '' }) => (/<[a-z][\s\S]*>/i.test(content)
  ? <div className={`rich-text text-muted ${className}`} dangerouslySetInnerHTML={{ __html: content }} />
  : <p className={`text-muted leading-relaxed whitespace-pre-line ${className}`}>{content}</p>);

const VALUES = [
  ['Quality', 'We check what we make, and we put right what is not good enough.'],
  ['Integrity', 'We say what a medicine does and what it does not do.'],
  ['Curiosity', 'We look for better ways to make and to take a medicine.'],
  ['Patients', 'Every decision ends with the person who takes the tablet.'],
  ['Partnership', 'Doctors, pharmacists and stockists can count on us.'],
];

export default function About() {
  const { settings, loading, brand } = useSettings();
  if (loading) return <div className="min-h-screen bg-foil" />;

  const filled = (key) => settings[key]?.trim();
  const chapters = [
    ['Our mission', filled('about_mission')], ['Our vision', filled('about_vision')], ['What we do', filled('about_what_we_do')],
    ['Our commitment', filled('about_commitment')], ['Research and development', filled('about_rnd')],
    ...Object.keys(settings).filter((k) => k.startsWith('about_custom_') && !k.endsWith('_title')).map((k) => [settings[`${k}_title`] || 'More about us', filled(k)]),
  ].filter(([, text]) => text);

  return (
    <main>
      <PageHero title={`About ${brand.short}`} render="about" look="capsule">
        <div className="max-w-xl w-full"><Text content={filled('about_company_details') || `${brand.name} supplies medicines and healthcare products.`} className="text-lg" /></div>
      </PageHero>

      {chapters.length > 0 && (
        <section className="max-w-[90rem] mx-auto px-5 md:px-10 py-20 md:py-32 space-y-20 md:space-y-28">
          {chapters.map(([title, text]) => (
            <div key={title} className="grid lg:grid-cols-[1fr_1.25fr] gap-x-12 gap-y-5">
              <h2 className="title text-5xl md:text-6xl text-secondary max-w-md">{title}</h2>
              <Text content={text} className="text-xl max-w-2xl" />
            </div>
          ))}
        </section>
      )}

      <section className="on-colour bg-secondary text-white overflow-hidden">
        <div className="max-w-[90rem] mx-auto px-5 md:px-10 py-20 md:py-32">
          <h2 className="title text-5xl md:text-8xl">What we hold on to</h2>
          {filled('about_values') && <Text content={settings.about_values} className="mt-6 text-lg max-w-3xl text-white/85!" />}
          <dl className="mt-16">
            {VALUES.map(([name, text], i) => (
              <div key={name} className="grid md:grid-cols-[1fr_1.1fr] gap-x-12 gap-y-1 items-baseline py-4" style={{ '--i': i }}>
                <dt className="title text-4xl md:text-7xl lg:pl-[calc(var(--i)*3.2vw)]">{name}</dt>
                <dd className="text-lg text-white/85 max-w-md">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="max-w-[90rem] mx-auto px-5 md:px-10 py-20 md:py-32 flex flex-wrap items-center justify-between gap-8">
        <h2 className="title text-5xl md:text-7xl max-w-3xl">See what we make, or write to us</h2>
        <div className="flex flex-wrap gap-4">
          <Link href="/products" className="btn">Our products</Link>
          <Link href="/#contact" className="btn-quiet">Contact us</Link>
        </div>
      </section>
    </main>
  );
}
