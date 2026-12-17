"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import PageHero from '../../../components/site/PageHero';
import Render, { renderFor } from '../../../components/three/Render';
import { fetchApi } from '../../../utils/api';
import { PRESCRIPTION_TYPES } from '../../../utils/content';

const lines = (text) => (text || '').split('\n').map((l) => l.trim()).filter(Boolean);

/** Stored as a JSON list, or as plain text separated by commas in older records */
const parseIngredients = (raw) => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch { /* plain text */ }
  return raw.split(',').map((s) => ({ name: s.trim() })).filter((r) => r.name);
};

const Picture = ({ product, className = '' }) => (product.imageUrl
  ? <img src={product.imageUrl} alt={product.name} loading="lazy" className={`object-contain ${className}`} />
  : <Render name={renderFor(`${product.category?.name || ''} ${product.name} ${product.packSize || ''}`, product.id)} className={className} />);

const Part = ({ title, children }) => (
  <section className="border-t border-line pt-5">
    <h3 className="title-sm text-lg text-ink mb-2">{title}</h3>
    <div className="text-muted leading-relaxed">{children}</div>
  </section>
);

const Details = ({ product, onClose }) => {
  const dialog = useRef(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const ingredients = parseIngredients(product.ingredients), effects = lines(product.sideEffects), usage = lines(product.usageInstructions);
  return (
    <dialog ref={dialog} onClose={onClose} onClick={(e) => e.target === dialog.current && dialog.current.close()} aria-label={product.name}
      className="m-auto w-[min(60rem,calc(100vw-2rem))] max-h-[92vh] p-0 rounded-4xl bg-board text-ink backdrop:bg-night/75">
      <div className="grid md:grid-cols-[19rem_1fr]">
        <div className="bg-foil p-8 grid place-items-center md:sticky md:top-0 md:self-start md:h-[92vh] md:max-h-[42rem] max-md:py-4"><Picture product={product} className="w-full max-md:max-w-44" /></div>
        <div className="p-6 md:p-10 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="title text-4xl md:text-6xl">{product.name}</h2>
              <p className="print text-muted mt-2">{[product.packSize, product.therapeuticArea, PRESCRIPTION_TYPES[product.prescriptionType]].filter(Boolean).join(', ')}</p>
            </div>
            <button type="button" onClick={() => dialog.current.close()} aria-label="Close" className="p-2 -m-2 rounded-full hover:bg-foil"><span className="material-symbols-outlined block">close</span></button>
          </div>
          {(product.detailedDescription || product.description) && <p className="text-lg text-muted leading-relaxed whitespace-pre-line">{product.detailedDescription || product.description}</p>}
          <Part title="Composition">
            {ingredients.length === 0 ? 'Composition not listed. Please contact us for details.' : (
              <table className="w-full text-left"><tbody>{ingredients.map((x, i) => (
                <tr key={i} className="border-b border-line last:border-0 align-top"><th className="py-2 pr-4 font-semibold text-ink">{x.name}</th><td className="py-2 pr-4 whitespace-nowrap">{x.strength}</td><td className="py-2">{x.purpose}</td></tr>
              ))}</tbody></table>
            )}
          </Part>
          <Part title="How to take it">{usage.length ? <ul className="list-disc pl-5 space-y-1">{usage.map((l, i) => <li key={i}>{l}</li>)}</ul> : 'Use as directed by your doctor. Read the leaflet in the pack.'}</Part>
          <Part title="Possible side effects">{effects.length ? <ul className="sm:columns-2 list-disc pl-5 space-y-1">{effects.map((l, i) => <li key={i}>{l}</li>)}</ul> : 'Not listed here. Read the leaflet in the pack or ask your doctor.'}</Part>
          {(product.storageConditions || product.licenseNumber) && <Part title="Storage and licence">{product.storageConditions && <p>{product.storageConditions}</p>}{product.licenseNumber && <p>Licence no. {product.licenseNumber}</p>}</Part>}
          <p className="text-sm text-muted">This information is for general guidance only. Read the label carefully before use.</p>
          <div className="flex flex-wrap gap-3">
            <Link href={`/?product=${encodeURIComponent(product.name)}#contact`} className="btn">Ask about this product</Link>
            {product.brochureUrl && <a href={product.brochureUrl} target="_blank" rel="noopener noreferrer" className="btn-quiet">Product description (PDF)</a>}
          </div>
        </div>
      </div>
    </dialog>
  );
};

const Message = ({ title, text, children }) => (
  <main className="min-h-[75vh] bg-foil flex flex-col items-center justify-center gap-5 px-5 pt-20 text-center">
    <Render name="capsules" className="w-56" />
    <h1 className="title text-4xl text-ink">{title}</h1>
    <p className="text-muted max-w-md">{text}</p>
    {children}
  </main>
);

/** "/products" is the whole catalogue; every other address must be an existing category */
const load = async (slug) => {
  const get = async (path) => { const res = await fetchApi(path); if (!res.ok) throw new Error(path); const data = await res.json(); return Array.isArray(data) ? data : []; };
  const active = (list) => list.filter((p) => p?.isActive);
  if (slug === 'products') return { category: { name: 'All products', slug, description: 'Browse our complete product range, or search by product name or ingredient.' }, products: active(await get('/api/products')) };
  const key = slug.toLowerCase();
  const category = (await get('/api/categories')).find((c) => c.slug?.toLowerCase() === key || c.name?.toLowerCase() === key);
  return category ? { category, products: active(await get(`/api/products/category/${category.slug}`)) } : { missing: true };
};

export default function CategoryPage({ params }) {
  const [state, setState] = useState({ loading: true });
  const [selected, setSelected] = useState(null);
  const [area, setArea] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    Promise.resolve(params).then(({ slug }) => load(slug)).then((s) => active && setState(s), (e) => { console.error(e); if (active) setState({ error: true }); });
    return () => { active = false; };
  }, [params]);

  const { category, products = [] } = state;
  const areas = [...new Set(products.map((p) => p.therapeuticArea).filter(Boolean))].sort();
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (state.products || []).filter((p) => (!area || p.therapeuticArea === area) && (!q || [p.name, p.description, p.ingredients].some((v) => v?.toLowerCase().includes(q))));
  }, [state.products, area, search]);

  if (state.loading) return <div className="min-h-screen bg-foil" />;
  if (state.missing) return <Message title="Page not found" text="This address does not exist, or the category was removed."><Link href="/products" className="btn">Browse all products</Link></Message>;
  if (state.error) return <Message title="The products could not be loaded" text="Check your connection and try again."><button type="button" className="btn" onClick={() => window.location.reload()}>Try again</button></Message>;

  return (
    <main>
      <PageHero title={category.name} text={category.description || category.headline} render={category.slug === 'products' ? 'carton' : renderFor(category.name, category.id)} look={category.slug === 'products' ? 'disc' : 'dawn'} />
      <div className="max-w-[90rem] mx-auto px-5 md:px-10 py-12 md:py-20">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3 mb-14">
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" placeholder="Search name or ingredient" className="field max-w-sm" />
          {areas.length > 1 && (
            <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Therapeutic area" className="field max-w-64">
              <option value="">All areas</option>
              {areas.map((a) => <option key={a}>{a}</option>)}
            </select>
          )}
          <p className="print text-muted sm:ml-auto">{shown.length} product{shown.length === 1 ? '' : 's'}</p>
        </div>

        {shown.length === 0 ? <p className="py-16 text-lg text-muted">{products.length === 0 ? 'Products will be listed here soon.' : 'No product matches. Try another word or clear the search.'}</p> : (
          <ul className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 md:gap-x-10 gap-y-14">
            {shown.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => setSelected(p)} className="pop w-full h-full text-left flex flex-col cursor-pointer">
                  <span className="disc bg-foil w-full"><Picture product={p} className={p.imageUrl ? 'w-[68%] h-[68%] mix-blend-multiply' : 'w-[92%]'} /></span>
                  <span className="pt-5 flex flex-col grow">
                    <strong className="title-sm text-2xl md:text-3xl">{p.name}</strong>
                    <span className="print text-muted mt-1">{[p.packSize, PRESCRIPTION_TYPES[p.prescriptionType]].filter(Boolean).join(', ')}</span>
                    {p.description && <span className="mt-2 text-muted line-clamp-2">{p.description}</span>}
                    <span className="mt-auto pt-4 font-semibold text-secondary underline underline-offset-4 decoration-1">Composition and use</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {selected && <Details key={selected.id} product={selected} onClose={() => setSelected(null)} />}
    </main>
  );
}
