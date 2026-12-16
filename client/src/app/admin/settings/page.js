"use client";

import React, { useState, useEffect } from 'react';
import { apiJson, fetchApi } from '../../../utils/api';
import RichTextEditor from '../../../components/admin/RichTextEditor';
import ListEditor from '../../../components/admin/ListEditor';
import { Field, inputCls } from '../../../components/admin/ui';

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    site_name: '',
    contact_email: '',
    contact_phone: '',
    office_address: '',
    about_text: '',
    facebook_url: '',
    twitter_url: '',
    linkedin_url: '',
    about_company_details: '',
    about_mission: '',
    about_vision: '',
    about_what_we_do: '',
    about_commitment: '',
    about_rnd: '',
    about_values: ''
  });
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false); // saving before the load finished would overwrite everything with blanks
  const [message, setMessage] = useState('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [customFields, setCustomFields] = useState([]); // Track custom keys separately for UI

  const loadSettings = async () => {
    try {
      const response = await fetchApi('/api/settings');
      if (response.ok) {
        const data = await response.json();
        
        const mergedSettings = { ...settings, ...data };
        setSettings(mergedSettings);
        setLoaded(true);

        const customKeys = Object.keys(data).filter(key => key.startsWith('about_custom_') && !key.endsWith('_title'));
        setCustomFields(customKeys);
      }
    } catch (err) {
      console.error('Failed to load settings', err);
      setMessage('Could not load the settings. Reload the page before making changes.');
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadSettings();
    });
    apiJson('/api/account').then((me) => setIsSuperAdmin(me.role === 'ROLE_SUPER_ADMIN')).catch(() => {});
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const addCustomField = () => {
    const key = `about_custom_${Date.now()}`;
    setCustomFields(prev => [...prev, key]);
    setSettings(prev => ({ ...prev, [key]: '' }));
  };

  const removeCustomField = (keyToRemove) => {
    setCustomFields(prev => prev.filter(key => key !== keyToRemove));
    setSettings(prev => {
      // null tells the server to delete the section
      return { ...prev, [keyToRemove]: null, [`${keyToRemove}_title`]: null };
    });
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!loaded) return;
    setSaving(true);
    setMessage('');
    
    try {
      const response = await fetchApi('/api/settings', {
        method: 'POST',
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        setMessage('Settings saved successfully!');
      } else {
        const errorData = await response.json().catch(() => ({}));
        setMessage(errorData.error || 'Failed to save settings.');
      }
    } catch (err) {
      setMessage('Error connecting to server.');
    }
    setSaving(false);
    
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="max-w-4xl pb-12 mx-auto">
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-primary font-headline-lg">Global Settings</h1>
        <button 
          onClick={handleSubmit} 
          disabled={saving || !loaded} 
          className="bg-primary hover:bg-primary/95 text-white px-8 py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm"
        >
          <span className="material-symbols-outlined text-base">save</span>
          {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>
      
      {message && (
        <div className={`p-4 rounded-xl mb-6 border text-sm ${
          message.includes('successfully') 
            ? 'bg-green-50 border-green-200 text-green-700' 
            : 'bg-red-50 border-red-200 text-red-600'
        }`}>
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Web config */}
        <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm">
          <h2 className="text-base font-bold text-primary mb-6 flex items-center gap-2 font-headline-md">
            <span className="material-symbols-outlined text-lg">web</span> Website Configuration
          </h2>
          <div className="grid grid-cols-1 gap-6">
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Site Name</label>
              <input 
                type="text" 
                name="site_name" 
                value={settings.site_name || ''} 
                onChange={handleChange} 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">About Us Text (Footer)</label>
              <textarea 
                name="about_text" 
                value={settings.about_text || ''} 
                onChange={handleChange} 
                rows="4" 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Logo link</label>
              <input type="text" name="logo_url" value={settings.logo_url || ''} onChange={handleChange} placeholder="/uploads/... (copy it from the Media Library)" className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Home page product picture link</label>
              <input type="text" name="hero_image_url" value={settings.hero_image_url || ''} onChange={handleChange} placeholder="/uploads/... (copy it from the Media Library)" className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" />
            </div>
          </div>
        </div>

        {/* Business */}
        <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-6">
          <h2 className="text-base font-bold text-primary font-headline-md">Business and design</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <Field label="Type of business">
              <select name="business_type" className={inputCls} value={settings.business_type || ''} onChange={handleChange}>
                <option value="">Choose...</option><option value="MANUFACTURER">Manufacturer (shows production and research sections)</option><option value="DISTRIBUTOR">Distributor or marketing company</option><option value="SHOP">Medical shop or pharmacy</option>
              </select>
            </Field>
            {isSuperAdmin && [['billing_enabled', 'Stock and billing'], ['module_crm', 'Doctors, leads and follow-ups'], ['module_field', 'Field force: visits, tour plans, RCPA, claims'], ['module_promotion', 'Promotion and samples'], ['module_distribution', 'Orders, schemes and stockists'], ['module_analytics', 'Analytics']].map(([name, label]) => (
              <Field key={name} label={`Module "${label}" (super admin only)`}>
                <select name={name} className={inputCls} value={settings[name] || 'true'} onChange={handleChange}><option value="true">On</option><option value="false">Off</option></select>
              </Field>
            ))}
            <Field label="Levels of your sales area, largest first"><input name="crm_levels" maxLength={200} placeholder="Zone,Region,Area,Territory" className={inputCls} value={settings.crm_levels || ''} onChange={handleChange} /></Field>
            <Field label="Travel: rupees per km with own vehicle"><input name="crm_km_rate" inputMode="decimal" className={inputCls} value={settings.crm_km_rate || ''} onChange={handleChange} /></Field>
            <Field label="Orders: highest manual discount % without approval (standard 10)"><input name="crm_discount_limit" inputMode="decimal" className={inputCls} value={settings.crm_discount_limit || ''} onChange={handleChange} /></Field>
            <Field label="Visits: warn when further away than ... metres (standard 500)"><input name="crm_visit_radius" inputMode="numeric" className={inputCls} value={settings.crm_visit_radius || ''} onChange={handleChange} /></Field>
            <Field label="Home page headline, first line"><input name="hero_title" maxLength={60} placeholder="Advanced Care" className={inputCls} value={settings.hero_title || ''} onChange={handleChange} /></Field>
            <Field label="Home page headline, second line"><input name="hero_title_2" maxLength={60} placeholder="For Better Health" className={inputCls} value={settings.hero_title_2 || ''} onChange={handleChange} /></Field>
            <div className="md:col-span-2"><Field label="Home page introduction"><textarea name="hero_text" rows="2" className={inputCls} value={settings.hero_text || ''} onChange={handleChange} /></Field></div>
          </div>
          <div className="flex flex-wrap gap-6">
            {[['theme_primary', 'Main colour', '#2563EB'], ['theme_dark', 'Dark colour', '#1E40AF'], ['theme_accent', 'Second colour', '#20B8B0']].map(([name, label, standard]) => (
              <div key={name} className="text-xs font-semibold text-[#475569]">
                <label>{label}<input type="color" name={name} value={settings[name] || standard} onChange={handleChange} className="block mt-1.5 w-24 h-10 rounded-lg border border-[#CBD5E1] bg-white cursor-pointer" /></label>
                {settings[name] ? <button type="button" className="mt-1 text-secondary" onClick={() => setSettings((prev) => ({ ...prev, [name]: '' }))}>Use standard</button> : <span className="block mt-1 font-normal">Standard</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Invoices */}
        {settings.billing_enabled !== 'false' && (
          <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-6">
            <div>
              <h2 className="text-base font-bold text-primary font-headline-md">Invoices</h2>
              <p className="text-xs text-[#64748B] mt-1">Address, phone, GSTIN and drug licence come from Contact Details below. A change applies to new invoices only.</p>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <Field label="Legal name of the business (empty = site name)"><input name="invoice_legal_name" maxLength={255} className={inputCls} value={settings.invoice_legal_name || ''} onChange={handleChange} /></Field>
              <Field label="GST scheme"><select name="gst_scheme" className={inputCls} value={settings.gst_scheme || 'REGULAR'} onChange={handleChange}><option value="REGULAR">Regular</option><option value="COMPOSITION">Composition (no GST on bills)</option></select></Field>
              <Field label="Invoice number prefix (1 to 3 capital letters or digits)"><input name="invoice_prefix" maxLength={3} pattern="[A-Z0-9]{1,3}" placeholder="INV" className={inputCls} value={settings.invoice_prefix || ''} onChange={handleChange} /></Field>
              <Field label="Printed below every invoice (bank account, terms)"><textarea name="invoice_terms" rows="3" className={inputCls} value={settings.invoice_terms || ''} onChange={handleChange} /></Field>
            </div>
          </div>
        )}

        {/* Contact details */}
        <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm">
          <h2 className="text-base font-bold text-primary mb-6 flex items-center gap-2 font-headline-md">
            <span className="material-symbols-outlined text-lg">contact_support</span> Contact Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Contact Email</label>
              <input 
                type="email" 
                name="contact_email" 
                value={settings.contact_email || ''} 
                onChange={handleChange} 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Contact Phone</label>
              <input 
                type="text" 
                name="contact_phone" 
                value={settings.contact_phone || ''} 
                onChange={handleChange} 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Office Address</label>
              <textarea 
                name="office_address" 
                value={settings.office_address || ''} 
                onChange={handleChange} 
                rows="2" 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Drug licence no.</label>
              <input type="text" name="drug_license" value={settings.drug_license || ''} onChange={handleChange} placeholder="" className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">CIN</label>
              <input type="text" name="company_cin" value={settings.company_cin || ''} onChange={handleChange} placeholder="" className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">GSTIN</label>
              <input type="text" name="company_gstin" value={settings.company_gstin || ''} onChange={handleChange} placeholder="" className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" />
            </div>
          </div>
        </div>

        {/* About details */}
        <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm">
          <h2 className="text-base font-bold text-primary mb-6 flex items-center gap-2 font-headline-md">
            <span className="material-symbols-outlined text-lg">info</span> About Page Content
          </h2>
          <div className="grid grid-cols-1 gap-6">
            <div>
              <label className="block text-xs font-bold text-[#475569] uppercase tracking-wider mb-2">Company Details</label>
              <RichTextEditor 
                name="about_company_details" 
                value={settings.about_company_details} 
                onChange={handleChange} 
                placeholder="Detailed description of the company..." 
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-[#475569] uppercase tracking-wider mb-2">Mission</label>
                <RichTextEditor 
                  name="about_mission" 
                  value={settings.about_mission} 
                  onChange={handleChange} 
                  placeholder="Our mission is..." 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#475569] uppercase tracking-wider mb-2">Vision</label>
                <RichTextEditor 
                  name="about_vision" 
                  value={settings.about_vision} 
                  onChange={handleChange} 
                  placeholder="Our vision is..." 
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-[#475569] uppercase tracking-wider mb-2">What We Do</label>
                <RichTextEditor 
                  name="about_what_we_do" 
                  value={settings.about_what_we_do} 
                  onChange={handleChange} 
                  placeholder="Describe key product portfolio and therapeutic areas..." 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#475569] uppercase tracking-wider mb-2">Our Commitment</label>
                <RichTextEditor 
                  name="about_commitment" 
                  value={settings.about_commitment} 
                  onChange={handleChange} 
                  placeholder="Describe manufacturing quality standards and compliance..." 
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] uppercase tracking-wider mb-2">Research &amp; Development</label>
              <RichTextEditor 
                name="about_rnd" 
                value={settings.about_rnd} 
                onChange={handleChange} 
                placeholder="R&D capabilities, synthesis, and formulation testing..." 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] uppercase tracking-wider mb-2">Values / Principles</label>
              <RichTextEditor 
                name="about_values" 
                value={settings.about_values} 
                onChange={handleChange} 
                placeholder="Quality, Integrity, Innovation..." 
              />
            </div>
            
            {/* Custom About Fields */}
            <div className="mt-6 border-t border-[#E2E8F0] pt-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold text-primary">Custom About Fields</h3>
                <button 
                  type="button" 
                  onClick={addCustomField} 
                  className="bg-[#EBF3F9] text-primary border border-primary/20 px-4 py-2 rounded-xl font-semibold text-xs flex items-center gap-1.5 hover:bg-primary/10 transition-colors select-none"
                >
                  <span className="material-symbols-outlined text-sm font-bold">add</span> Add Field
                </button>
              </div>
              
              {customFields.length === 0 ? (
                <p className="text-[#64748B] text-sm italic font-medium p-4 bg-[#FAFBFD] border border-dashed border-[#CBD5E1] rounded-2xl">
                  No custom fields added yet. Use these for extra sections like &quot;History&quot;, &quot;Awards&quot;, etc.
                </p>
              ) : (
                <div className="space-y-6">
                  {customFields.map(key => (
                    <div key={key} className="flex gap-4 items-start bg-[#FAFBFD] p-5 rounded-2xl border border-[#CBD5E1]">
                      <div className="grow space-y-4">
                        <input 
                          type="text" 
                          placeholder="Section Title (e.g., Our History)"
                          value={settings[`${key}_title`] || ''}
                          onChange={(e) => setSettings(prev => ({ ...prev, [`${key}_title`]: e.target.value }))}
                          className="w-full px-4 py-2.5 bg-white border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm font-bold text-[#0F172A]" 
                        />
                        <RichTextEditor 
                          name={key}
                          value={settings[key]}
                          onChange={handleChange}
                          placeholder="Section Content..."
                        />
                      </div>
                      <button 
                        type="button" 
                        onClick={() => removeCustomField(key)} 
                        className="text-red-500 hover:bg-red-50 p-2.5 rounded-xl border border-transparent hover:border-red-100 transition-colors shrink-0"
                      >
                        <span className="material-symbols-outlined text-xl block">delete</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Facts shown on the public site. Each block stays hidden while its list is empty. */}
        <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-8">
          <div>
            <h2 className="text-base font-bold text-primary font-headline-md">Company facts</h2>
            <p className="text-xs text-[#64748B] mt-1">Publish only what you can prove. A block with no entries is not shown on the website.</p>
          </div>
          {[
            ['home_stats', 'Key figures (home page)', [['value', 'Figure, e.g. 50+'], ['label', 'What it counts']]],
            ['certifications', 'Certifications', [['name', 'e.g. WHO-GMP'], ['number', 'Certificate number']]],
            ['partners', 'Partners (with their permission)', [['name', 'Partner name'], ['image', 'Logo link, /uploads/...']]],
            ['leadership', 'Leadership', [['name', 'Name'], ['role', 'Position'], ['bio', 'Short biography'], ['image', 'Photo link, /uploads/...']]],
          ].map(([name, label, fields]) => (
            <ListEditor key={name} label={label} fields={fields} value={settings[name]} onChange={(value) => setSettings(prev => ({ ...prev, [name]: value }))} />
          ))}
        </div>

        {/* Legal */}
        <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-6">
          <div>
            <h2 className="text-base font-bold text-primary font-headline-md">Legal pages</h2>
            <p className="text-xs text-[#64748B] mt-1">While a field is empty the website shows a general draft. Have your own text checked by a lawyer.</p>
          </div>
          {[['privacy_policy', 'Privacy policy'], ['terms_conditions', 'Terms & conditions']].map(([name, label]) => (
            <div key={name}>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">{label}</label>
              <RichTextEditor name={name} value={settings[name]} onChange={handleChange} placeholder={label} />
            </div>
          ))}
        </div>

        {/* Socials */}
        <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm">
          <h2 className="text-base font-bold text-primary mb-6 flex items-center gap-2 font-headline-md">
            <span className="material-symbols-outlined text-lg">share</span> Social Media Links
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Facebook URL</label>
              <input 
                type="url" 
                name="facebook_url" 
                value={settings.facebook_url || ''} 
                onChange={handleChange} 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Twitter URL</label>
              <input 
                type="url" 
                name="twitter_url" 
                value={settings.twitter_url || ''} 
                onChange={handleChange} 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">LinkedIn URL</label>
              <input 
                type="url" 
                name="linkedin_url" 
                value={settings.linkedin_url || ''} 
                onChange={handleChange} 
                className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" 
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2">Instagram URL</label>
              <input type="text" name="instagram_url" value={settings.instagram_url || ''} onChange={handleChange} placeholder="https://instagram.com/yourcompany" className="w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm" />
            </div>
          </div>
        </div>

      </form>
    </div>
  );
}
