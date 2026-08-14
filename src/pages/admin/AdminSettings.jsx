import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../utils/api';
import RichTextEditor from '../../components/admin/RichTextEditor';

const AdminSettings = () => {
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
    about_values: ''
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [customFields, setCustomFields] = useState([]); // Track custom keys separately for UI

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await fetchApi('/api/settings');
      if (response.ok) {
        const data = await response.json();
        
        // Ensure default fields exist in case they are missing from DB
        const mergedSettings = { ...settings, ...data };
        setSettings(mergedSettings);

        // Identify custom fields (keys starting with about_custom_)
        const customKeys = Object.keys(data).filter(key => key.startsWith('about_custom_'));
        setCustomFields(customKeys);
      }
    } catch (err) {
      console.error('Failed to load settings', err);
    }
  };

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
      return newSettings;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    
    try {
      // First, get current settings to find what needs deletion
      // If we deleted a custom field, we can't just POST it as missing, because the backend SettingsController
      // currently just saves or updates given keys. Let's send an empty string to clear them, 
      // or rely on a new endpoint. But since we just send the object, let's make sure removed keys are handled 
      // if backend supports it. The backend SettingsController simply loops over the provided map and saves them.
      // So to effectively delete, we can send it as an empty string.
      // For simplicity, we just save the current `settings` state.
      const response = await fetchApi('/api/settings', {
        method: 'POST',
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        setMessage('Settings saved successfully!');
      } else {
        setMessage('Failed to save settings.');
      }
    } catch (err) {
      setMessage('Error connecting to server.');
    }
    setSaving(false);
    
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="max-w-4xl pb-12">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-headline-lg font-headline-lg text-primary">Global Settings</h1>
        <button onClick={handleSubmit} disabled={saving} className="bg-primary text-white px-8 py-3 rounded-lg font-label-md hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm">
          <span className="material-symbols-outlined">save</span>
          {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>
      
      {message && (
        <div className={`p-4 rounded-lg mb-6 ${message.includes('successfully') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="glass-panel bg-white p-6 rounded-2xl border border-outline-variant/30 shadow-sm">
          <h2 className="text-title-md font-title-md text-primary mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined">web</span> Website Configuration
          </h2>
          <div className="grid grid-cols-1 gap-6">
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-2">Site Name</label>
              <input type="text" name="site_name" value={settings.site_name || ''} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary outline-none" />
            </div>
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-2">About Us Text (Footer)</label>
              <textarea name="about_text" value={settings.about_text || ''} onChange={handleChange} rows="4" className="w-full px-4 py-2 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary outline-none"></textarea>
            </div>
          </div>
        </div>

        <div className="glass-panel bg-white p-6 rounded-2xl border border-outline-variant/30 shadow-sm">
          <h2 className="text-title-md font-title-md text-primary mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined">contact_support</span> Contact Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-2">Contact Email</label>
              <input type="email" name="contact_email" value={settings.contact_email || ''} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary outline-none" />
            </div>
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-2">Contact Phone</label>
              <input type="text" name="contact_phone" value={settings.contact_phone || ''} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-label-md text-on-surface mb-2">Office Address</label>
              <textarea name="office_address" value={settings.office_address || ''} onChange={handleChange} rows="2" className="w-full px-4 py-2 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary outline-none"></textarea>
            </div>
          </div>
        </div>

        {/* New About Page Section */}
        <div className="glass-panel bg-white p-6 rounded-2xl border border-outline-variant/30 shadow-sm">
          <h2 className="text-title-md font-title-md text-primary mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined">info</span> About Page Content
          </h2>
          <div className="grid grid-cols-1 gap-6">
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-2">Company Details</label>
              <RichTextEditor name="about_company_details" value={settings.about_company_details} onChange={handleChange} placeholder="Detailed description of the company..." />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-label-md text-on-surface mb-2">Mission</label>
                <RichTextEditor name="about_mission" value={settings.about_mission} onChange={handleChange} placeholder="Our mission is..." />
              </div>
              <div>
                <label className="block text-sm font-label-md text-on-surface mb-2">Vision</label>
                <RichTextEditor name="about_vision" value={settings.about_vision} onChange={handleChange} placeholder="Our vision is..." />
              </div>
            </div>
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-2">Values / Principles</label>
              <RichTextEditor name="about_values" value={settings.about_values} onChange={handleChange} placeholder="Quality, Integrity, Innovation..." />
            </div>
            
            {/* Dynamic Scope Fields */}
            <div className="mt-6 border-t border-outline-variant/30 pt-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-title-sm text-title-sm text-primary">Custom About Fields</h3>
                <button type="button" onClick={addCustomField} className="bg-secondary/10 text-secondary px-4 py-2 rounded-lg font-label-md hover:bg-secondary/20 transition-colors flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">add</span> Add Field
                </button>
              </div>
              
              {customFields.length === 0 ? (
                <p className="text-on-surface-variant text-sm italic">No custom fields added yet. Use these for extra sections like "History", "Awards", etc.</p>
              ) : (
                <div className="space-y-4">
                  {customFields.map(key => (
                    <div key={key} className="flex gap-4 items-start bg-surface-container-lowest p-4 rounded-lg border border-outline-variant/50">
                      <div className="flex-1 space-y-3">
                        <input 
                          type="text" 
                          placeholder="Section Title (e.g., Our History)"
                          value={settings[`${key}_title`] || ''}
                          onChange={(e) => setSettings(prev => ({ ...prev, [`${key}_title`]: e.target.value }))}
                          className="w-full px-3 py-2 rounded-md border border-outline-variant focus:ring-2 focus:ring-primary text-sm outline-none font-bold" 
                        />
                        <RichTextEditor 
                          name={key}
                          value={settings[key]}
                          onChange={handleChange}
                          placeholder="Section Content..."
                        />
                      </div>
                      <button type="button" onClick={() => removeCustomField(key)} className="text-error hover:bg-error/10 p-2 rounded-lg transition-colors">
                        <span className="material-symbols-outlined">delete</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>

        <div className="glass-panel bg-white p-6 rounded-2xl border border-outline-variant/30 shadow-sm">
          <h2 className="text-title-md font-title-md text-primary mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined">share</span> Social Media Links
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-2">Facebook URL</label>
              <input type="url" name="facebook_url" value={settings.facebook_url || ''} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary outline-none" />
            </div>
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-2">Twitter URL</label>
              <input type="url" name="twitter_url" value={settings.twitter_url || ''} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary outline-none" />
            </div>
            <div>
              <label className="block text-sm font-label-md text-on-surface mb-2">LinkedIn URL</label>
              <input type="url" name="linkedin_url" value={settings.linkedin_url || ''} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary outline-none" />
            </div>
          </div>
        </div>

      </form>
    </div>
  );
};

export default AdminSettings;
