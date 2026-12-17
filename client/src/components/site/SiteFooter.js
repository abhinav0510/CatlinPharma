"use client";

import BrandLogo from './BrandLogo';
import { useState } from 'react';
import Link from 'next/link';
import { useSettings } from '../../hooks/useSettings';
import { submitInquiry } from '../../utils/api';
import { parseList } from '../../utils/content';
import { useCategories } from './SiteMenu';
import SocialLinks from './SocialLinks';

const Column = ({ title, children }) => (
  <div>
    <h4 className="title-sm text-2xl text-white mb-4">{title}</h4>
    {children}
  </div>
);

const FooterLink = ({ href, children }) => (
  <li>
    <Link href={href} className="hover:text-white hover:underline">{children}</Link>
  </li>
);

const Newsletter = () => {
  const [state, setState] = useState({ status: 'idle', text: '' });

  const subscribe = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setState({ status: 'sending', text: '' });
    const result = await submitInquiry({ type: 'NEWSLETTER', email: data.get('email'), consent: data.get('consent') === 'on' });
    setState(result.ok
      ? { status: 'done', text: 'Thank you, you are on the list.' }
      : { status: 'error', text: result.error });
    if (result.ok) form.reset();
  };

  return (
    <div className="py-8 my-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h3 className="title-sm text-4xl text-white">Stay updated</h3>
        <p className="text-white/70 mt-1">News about our products, by e-mail.</p>
        {state.text && (
          <p role="status" className={`text-sm font-semibold mt-2 ${state.status === 'done' ? 'text-green-300' : 'text-red-300'}`}>{state.text}</p>
        )}
      </div>
      <form onSubmit={subscribe} className="w-full md:max-w-md space-y-2">
        <div className="flex gap-5 text-white">
          <input
            type="email"
            name="email"
            required
            aria-label="E-mail address for the newsletter"
            placeholder="Your e-mail address"
            className="field flex-1 min-w-0"
          />
          <button disabled={state.status === 'sending'} className="btn-quiet text-white">
            {state.status === 'sending' ? 'Sending...' : 'Subscribe'}
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm text-white/70">
          <input type="checkbox" name="consent" required className="accent-secondary" />
          <span>I agree to receive e-mails (<Link href="/privacy-policy" className="underline">privacy policy</Link>)</span>
        </label>
      </form>
    </div>
  );
};

export default function SiteFooter() {
  const { settings, brand } = useSettings();
  const categories = useCategories();
  const certifications = parseList(settings.certifications);

  return (
    <footer className="w-full pt-20 pb-10 bg-night text-white/75">
      <div className="max-w-[90rem] mx-auto px-5 md:px-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr] gap-10">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandLogo brand={brand} className="h-10" />
              <span className="title-sm text-3xl text-white">{brand.name}</span>
            </div>
            {settings.about_text && <p className="leading-relaxed">{settings.about_text}</p>}
            <SocialLinks settings={settings} className="flex gap-3 pt-2" />
          </div>

          <Column title="Company">
            <ul className="space-y-2.5">
              <FooterLink href="/about">About us</FooterLink>
              <FooterLink href="/dealers">Dealer network</FooterLink>
              <FooterLink href="/blogs">News &amp; blogs</FooterLink>
              <FooterLink href="/gallery">Gallery</FooterLink>
              <FooterLink href="/careers">Careers</FooterLink>
              <FooterLink href="/#contact">Contact us</FooterLink>
            </ul>
          </Column>

          <Column title="Our products">
            <ul className="space-y-2.5">
              <FooterLink href="/products">All products</FooterLink>
              {categories.map((c) => <FooterLink key={c.id} href={`/${c.slug}`}>{c.name}</FooterLink>)}
            </ul>
          </Column>

          <Column title="Contact">
            <div className="space-y-2.5">
              <p className="font-semibold text-white">{brand.name}</p>
              {settings.office_address && <p className="whitespace-pre-line">{settings.office_address}</p>}
              {settings.contact_email && <p><a href={`mailto:${settings.contact_email}`} className="hover:text-white break-all">{settings.contact_email}</a></p>}
              {settings.contact_phone && <p><a href={`tel:${settings.contact_phone.replace(/[^+\d]/g, '')}`} className="hover:text-white">{settings.contact_phone}</a></p>}
              {settings.drug_license && <p>Drug licence no.: {settings.drug_license}</p>}
              {settings.company_cin && <p>CIN: {settings.company_cin}</p>}
              {settings.company_gstin && <p>GSTIN: {settings.company_gstin}</p>}
              <p>
                <Link href="/report-side-effect" className="inline-flex items-center gap-1.5 font-semibold text-white underline underline-offset-4">
                  <span className="material-symbols-outlined text-base">emergency_home</span>
                  Report a side effect
                </Link>
              </p>
            </div>
          </Column>
        </div>

        <Newsletter />

        {certifications.length > 0 && (
          <div className="flex flex-wrap gap-3 mb-6">
            {certifications.map((c, i) => (
              <span key={i} className="inline-flex items-center gap-2 bg-night-line px-5 py-2.5 rounded-full text-sm font-semibold text-white">
                <span className="material-symbols-outlined text-base">verified</span>
                {c.name}{c.number ? ` (${c.number})` : ''}
              </span>
            ))}
          </div>
        )}

        <p className="text-sm text-white/70 leading-relaxed mb-6 max-w-3xl">
          Product information on this site is for general guidance and does not replace the advice of a doctor or pharmacist.
          Prescription medicines are supplied only against a valid prescription.
        </p>
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-white/70">
          <p>© {new Date().getFullYear()} {brand.name}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy-policy" className="hover:text-white">Privacy policy</Link>
            <Link href="/terms" className="hover:text-white">Terms &amp; conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
