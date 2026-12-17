"use client";

import Link from 'next/link';
import PageHero from '../../../components/site/PageHero';
import Render from '../../../components/three/Render';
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
      <PageHero title={`About ${brand.short}`} render="about">
        <div className="max-w-xl w-full"><Text content={filled('about_company_details') || `${brand.name} supplies medicines and healthcare products.`} className="text-lg" /></div>
      </PageHero>

      {chapters.length > 0 && (
        <section className="max-w-7xl mx-auto px-5 md:px-10 py-20 md:py-28 divide-y divide-line border-b border-line">
          {chapters.map(([title, text]) => (
            <div key={title} className="py-12 first:pt-0 grid lg:grid-cols-[1fr_1.6fr] gap-x-12 gap-y-5">
              <h2 className="title text-3xl md:text-4xl text-ink">{title}</h2>
              <Text content={text} className="text-lg max-w-2xl" />
            </div>
          ))}
        </section>
      )}

      <section className="bg-foil">
        <div className="max-w-7xl mx-auto px-5 md:px-10 py-20 md:py-28">
          <h2 className="title text-4xl md:text-6xl text-ink">What we hold on to</h2>
          {filled('about_values') && <Text content={settings.about_values} className="mt-6 text-lg max-w-3xl" />}
          <dl className="mt-12 foil p-6 md:p-10 grid sm:grid-cols-2 lg:grid-cols-5 gap-x-8 gap-y-10">
            {VALUES.map(([name, text], i) => (
              <div key={name}>
                <span className="cavity w-24 mb-5" aria-hidden="true"><Render name={i % 2 ? 'capsules' : 'tablets'} className="w-[80%]" /></span>
                <dt className="title-sm text-xl text-ink">{name}</dt>
                <dd className="mt-2 text-muted leading-relaxed">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 md:px-10 py-20 md:py-28 flex flex-wrap items-center justify-between gap-8">
        <h2 className="title text-4xl md:text-5xl text-ink max-w-2xl">See what we make, or write to us</h2>
        <div className="flex flex-wrap gap-4">
          <Link href="/products" className="btn">Our products</Link>
          <Link href="/#contact" className="btn-quiet">Contact us</Link>
        </div>
      </section>
    </main>
  );
}
