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
    <h4 className="font-extrabold text-secondary text-xs tracking-wider uppercase mb-2">{title}</h4>
    <div className="w-6 h-0.5 bg-brand rounded-full mb-5" />
    {children}
  </div>
);

const FooterLink = ({ href, children }) => (
  <li>
    <Link href={href} className="hover:text-brand transition-colors">{children}</Link>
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
    <div className="bg-[#FAFBFD] border border-[#E2E8F0] p-6 md:px-10 my-10 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h3 className="font-extrabold text-sm text-[#0F172A]">Stay updated</h3>
        <p className="text-xs text-[#64748B] mt-0.5">News about our products, by e-mail.</p>
        {state.text && (
          <p role="status" className={`text-xs font-semibold mt-2 ${state.status === 'done' ? 'text-green-700' : 'text-red-600'}`}>{state.text}</p>
        )}
      </div>
      <form onSubmit={subscribe} className="w-full md:max-w-md space-y-2">
        <div className="flex gap-2">
          <input
            type="email"
            name="email"
            required
            aria-label="E-mail address for the newsletter"
            placeholder="Your e-mail address"
            className="flex-1 min-w-0 px-5 py-3 bg-white border border-[#E2E8F0] focus:border-brand rounded-full text-xs outline-none"
          />
          <button disabled={state.status === 'sending'} className="bg-secondary hover:bg-brand-dark disabled:opacity-50 text-white px-5 rounded-full font-bold text-xs">
            {state.status === 'sending' ? 'Sending...' : 'Subscribe'}
          </button>
        </div>
        <label className="flex items-center gap-2 text-[11px] text-[#64748B]">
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
    <footer className="w-full pt-14 pb-8 px-6 md:px-12 bg-white border-t border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandLogo brand={brand} className="h-10" />
              <span className="font-black text-[#0F172A]">{brand.name}</span>
            </div>
            {settings.about_text && <p className="text-xs text-[#64748B] leading-relaxed">{settings.about_text}</p>}
            <SocialLinks settings={settings} className="flex gap-3 pt-2" />
          </div>

          <Column title="Company">
            <ul className="space-y-3 text-xs font-bold text-[#475569]">
              <FooterLink href="/about">About us</FooterLink>
              <FooterLink href="/dealers">Dealer network</FooterLink>
              <FooterLink href="/blogs">News &amp; blogs</FooterLink>
              <FooterLink href="/gallery">Gallery</FooterLink>
              <FooterLink href="/careers">Careers</FooterLink>
              <FooterLink href="/#contact">Contact us</FooterLink>
            </ul>
          </Column>

          <Column title="Our products">
            <ul className="space-y-3 text-xs font-bold text-[#475569]">
              <FooterLink href="/products">All products</FooterLink>
              {categories.map((c) => <FooterLink key={c.id} href={`/${c.slug}`}>{c.name}</FooterLink>)}
            </ul>
          </Column>

          <Column title="Contact">
            <div className="space-y-3 text-xs text-[#64748B]">
              <p className="font-bold text-[#0F172A]">{brand.name}</p>
              {settings.office_address && <p className="whitespace-pre-line">{settings.office_address}</p>}
              {settings.contact_email && <p><a href={`mailto:${settings.contact_email}`} className="hover:text-brand break-all">{settings.contact_email}</a></p>}
              {settings.contact_phone && <p><a href={`tel:${settings.contact_phone.replace(/[^+\d]/g, '')}`} className="hover:text-brand">{settings.contact_phone}</a></p>}
              {settings.drug_license && <p>Drug licence no.: {settings.drug_license}</p>}
              {settings.company_cin && <p>CIN: {settings.company_cin}</p>}
              {settings.company_gstin && <p>GSTIN: {settings.company_gstin}</p>}
              <p>
                <Link href="/report-side-effect" className="inline-flex items-center gap-1.5 font-bold text-red-700 hover:underline">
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
              <span key={i} className="inline-flex items-center gap-2 border border-brand-100 bg-[#F0F7FF] px-4 py-2 rounded-xl text-[11px] font-bold text-secondary">
                <span className="material-symbols-outlined text-base">verified</span>
                {c.name}{c.number ? ` (${c.number})` : ''}
              </span>
            ))}
          </div>
        )}

        <p className="text-[11px] text-[#64748B] leading-relaxed mb-4">
          Product information on this site is for general guidance and does not replace the advice of a doctor or pharmacist.
          Prescription medicines are supplied only against a valid prescription.
        </p>
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-[11px] font-semibold text-[#64748B]">
          <p>© {new Date().getFullYear()} {brand.name}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy-policy" className="hover:text-brand">Privacy policy</Link>
            <Link href="/terms" className="hover:text-brand">Terms &amp; conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
