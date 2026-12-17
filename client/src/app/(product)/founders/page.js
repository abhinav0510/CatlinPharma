"use client";

import PageHero from '../../../components/site/PageHero';
import { useSettings } from '../../../hooks/useSettings';
import { parseList } from '../../../utils/content';

export default function Leadership() {
  const { settings, brand } = useSettings();
  const people = parseList(settings.leadership).filter((p) => p.name);
  return (
    <main>
      <PageHero title="Leadership" text={`The people behind ${brand.name}.`} render="founders" look="capsule" />
      <div className="max-w-[90rem] mx-auto px-5 md:px-10 py-16 md:py-24">
        {people.length === 0 ? <p className="text-lg text-muted">Our leadership profiles will be published here soon.</p> : (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-14">
            {people.map((p, i) => (
              <li key={i}>
                <div className="foil rounded-full! aspect-[3/4] overflow-hidden grid place-items-center">
                  {p.image ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" /> : <span className="title text-8xl text-secondary" aria-hidden="true">{p.name[0]}</span>}
                </div>
                <h2 className="title-sm text-3xl mt-6">{p.name}</h2>
                {p.role && <p className="print text-muted">{p.role}</p>}
                {p.bio && <p className="mt-3 text-muted leading-relaxed">{p.bio}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
