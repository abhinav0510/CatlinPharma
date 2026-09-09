"use client";

import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../../utils/api';
import RichTextEditor from '../../../components/admin/RichTextEditor';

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
    about_values: '',
    stat_years: '',
    stat_products: '',
    stat_countries: '',
    stat_commitment: '',
    about_feature_1_title: '',
    about_feature_1_desc: '',
    about_feature_2_title: '',
    about_feature_2_desc: '',
    about_feature_3_title: '',
    about_feature_3_desc: '',
    about_feature_4_title: '',
    about_feature_4_desc: ''
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [customFields, setCustomFields] = useState([]); // Track custom keys separately for UI

  const loadSettings = async () => {
    try {
      const response = await fetchApi('/api/settings');
      if (response.ok) {
        const data = await response.json();
        
        const mergedSettings = { ...settings, ...data };
        setSettings(mergedSettings);

        const customKeys = Object.keys(data).filter(key => key.startsWith('about_custom_') && !key.endsWith('_title'));
        setCustomFields(customKeys);
      }
    } catch (err) {
      console.error('Failed to load settings', err);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadSettings();
    });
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
      const newSettings = { ...prev };
      delete newSettings[keyToRemove];
      delete newSettings[`${keyToRemove}_title`];
      return newSettings;
    });
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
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
          disabled={saving} 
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
          </div>
        </div>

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

            {/* About Page Statistics */}
            <div className="mt-6 border-t border-[#E2E8F0] pt-6">
              <h3 className="text-sm font-bold text-primary mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-base">bar_chart</span> Statistics &amp; Metrics
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">Years of Excellence</label>
                  <input 
                    type="text" 
                    name="stat_years" 
                    value={settings.stat_years || ''} 
                    onChange={handleChange} 
                    placeholder="20+"
                    className="w-full px-3 py-2 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl text-sm font-bold text-[#0F172A]" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">Quality Products</label>
                  <input 
                    type="text" 
                    name="stat_products" 
                    value={settings.stat_products || ''} 
                    onChange={handleChange} 
                    placeholder="300+"
                    className="w-full px-3 py-2 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl text-sm font-bold text-[#0F172A]" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">Countries Served</label>
                  <input 
                    type="text" 
                    name="stat_countries" 
                    value={settings.stat_countries || ''} 
                    onChange={handleChange} 
                    placeholder="25+"
                    className="w-full px-3 py-2 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl text-sm font-bold text-[#0F172A]" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">Commitment to Quality</label>
                  <input 
                    type="text" 
                    name="stat_commitment" 
                    value={settings.stat_commitment || ''} 
                    onChange={handleChange} 
                    placeholder="100%"
                    className="w-full px-3 py-2 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl text-sm font-bold text-[#0F172A]" 
                  />
                </div>
              </div>
            </div>

            {/* About Page Feature Cards */}
            <div className="mt-6 border-t border-[#E2E8F0] pt-6">
              <h3 className="text-sm font-bold text-primary mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-base">grid_view</span> Key Feature Cards (4 Cards)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl space-y-2">
                  <span className="text-xs font-bold text-[#0D9488]">Card 1</span>
                  <input 
                    type="text" 
                    name="about_feature_1_title" 
                    value={settings.about_feature_1_title || ''} 
                    onChange={handleChange} 
                    placeholder="Quality Assured"
                    className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs font-bold" 
                  />
                  <input 
                    type="text" 
                    name="about_feature_1_desc" 
                    value={settings.about_feature_1_desc || ''} 
                    onChange={handleChange} 
                    placeholder="All our products are manufactured under strict quality standards."
                    className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs" 
                  />
                </div>

                <div className="p-4 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl space-y-2">
                  <span className="text-xs font-bold text-[#0D9488]">Card 2</span>
                  <input 
                    type="text" 
                    name="about_feature_2_title" 
                    value={settings.about_feature_2_title || ''} 
                    onChange={handleChange} 
                    placeholder="Scientifically Formulated"
                    className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs font-bold" 
                  />
                  <input 
                    type="text" 
                    name="about_feature_2_desc" 
                    value={settings.about_feature_2_desc || ''} 
                    onChange={handleChange} 
                    placeholder="Evidence-based formulations for effective and safe results."
                    className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs" 
                  />
                </div>

                <div className="p-4 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl space-y-2">
                  <span className="text-xs font-bold text-[#0D9488]">Card 3</span>
                  <input 
                    type="text" 
                    name="about_feature_3_title" 
                    value={settings.about_feature_3_title || ''} 
                    onChange={handleChange} 
                    placeholder="Advanced Manufacturing"
                    className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs font-bold" 
                  />
                  <input 
                    type="text" 
                    name="about_feature_3_desc" 
                    value={settings.about_feature_3_desc || ''} 
                    onChange={handleChange} 
                    placeholder="State-of-the-art facilities and cutting-edge technology."
                    className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs" 
                  />
                </div>

                <div className="p-4 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl space-y-2">
                  <span className="text-xs font-bold text-[#0D9488]">Card 4</span>
                  <input 
                    type="text" 
                    name="about_feature_4_title" 
                    value={settings.about_feature_4_title || ''} 
                    onChange={handleChange} 
                    placeholder="Better Health Outcomes"
                    className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs font-bold" 
                  />
                  <input 
                    type="text" 
                    name="about_feature_4_desc" 
                    value={settings.about_feature_4_desc || ''} 
                    onChange={handleChange} 
                    placeholder="Committed to delivering products that improve and save lives."
                    className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs" 
                  />
                </div>
              </div>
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
          </div>
        </div>

      </form>
    </div>
  );
}
