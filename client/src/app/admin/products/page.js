"use client";

import React, { useState, useEffect, useRef } from 'react';
import { fetchApi } from '../../../utils/api';
import { PRESCRIPTION_TYPES } from '../../../utils/content';

/* ─── Ingredients Table Editor ─────────────────────────────────────────────── */
const EMPTY_ROW = { name: '', strength: '', purpose: '' };

const IngredientsTableEditor = ({ value, onChange }) => {
  // Parse existing value (JSON array or legacy plain text)
  const parseRows = (raw) => {
    if (!raw) return [{ ...EMPTY_ROW }];
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (_) { }
    // Legacy plain text — convert first token as name
    if (raw.trim()) {
      return raw.split(',').map(s => ({ name: s.trim(), strength: '', purpose: '' })).filter(r => r.name);
    }
    return [{ ...EMPTY_ROW }];
  };

  const [rows, setRows] = useState(() => parseRows(value));
  const lastSent = useRef(value || '');

  // Keep parent form state in sync
  useEffect(() => {
    const hasContent = rows.some(r => r.name || r.strength || r.purpose);
    const next = hasContent ? JSON.stringify(rows) : '';
    if (next === lastSent.current) return;
    lastSent.current = next;
    onChange(next);
  }, [rows]);

  // Re-parse when external value changes (e.g. editing an existing product)
  useEffect(() => {
    if ((value || '') === lastSent.current) return;
    lastSent.current = value || '';
    Promise.resolve().then(() => {
      setRows(parseRows(value));
    });
  }, [value]);

  const updateRow = (idx, field, val) => {
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, [field]: val } : r));
  };

  const addRow = () => setRows(prev => [...prev, { ...EMPTY_ROW }]);

  const removeRow = (idx) => {
    setRows(prev => prev.length === 1 ? [{ ...EMPTY_ROW }] : prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="rounded-xl border border-[#CBD5E1] overflow-hidden">
      {/* Table header */}
      <div className="grid grid-cols-[2fr_1fr_2fr_36px] bg-brand-50 border-b border-[#CBD5E1]">
        <div className="px-3 py-2 text-[10px] font-black text-secondary uppercase tracking-wider">Ingredient</div>
        <div className="px-3 py-2 text-[10px] font-black text-secondary uppercase tracking-wider">Strength</div>
        <div className="px-3 py-2 text-[10px] font-black text-secondary uppercase tracking-wider">Purpose</div>
        <div />
      </div>

      {/* Rows */}
      {rows.map((row, idx) => (
        <div
          key={idx}
          className={`grid grid-cols-[2fr_1fr_2fr_36px] border-b border-[#F1F5F9] ${idx % 2 === 1 ? 'bg-[#FAFBFD]' : 'bg-white'} group`}
        >
          <input
            type="text"
            value={row.name}
            onChange={e => updateRow(idx, 'name', e.target.value)}
            placeholder="e.g. Paracetamol"
            className="px-3 py-2.5 text-sm text-[#1E293B] bg-transparent border-r border-[#F1F5F9] focus:outline-none focus:bg-brand-50/40 transition-colors placeholder:text-[#CBD5E1]"
          />
          <input
            type="text"
            value={row.strength}
            onChange={e => updateRow(idx, 'strength', e.target.value)}
            placeholder="500 mg"
            className="px-3 py-2.5 text-sm text-[#1E293B] bg-transparent border-r border-[#F1F5F9] focus:outline-none focus:bg-brand-50/40 transition-colors placeholder:text-[#CBD5E1]"
          />
          <input
            type="text"
            value={row.purpose}
            onChange={e => updateRow(idx, 'purpose', e.target.value)}
            placeholder="Pain reliever"
            className="px-3 py-2.5 text-sm text-[#1E293B] bg-transparent focus:outline-none focus:bg-brand-50/40 transition-colors placeholder:text-[#CBD5E1]"
          />
          {/* Remove row button */}
          <button
            type="button"
            onClick={() => removeRow(idx)}
            title="Remove row"
            className="flex items-center justify-center text-[#CBD5E1] hover:text-red-400 hover:bg-red-50 transition-colors"
          >
            <span className="material-symbols-outlined text-base">remove</span>
          </button>
        </div>
      ))}

      {/* Add row footer */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#F8FAFC] border-t border-[#E2E8F0]">
        <span className="text-[11px] text-[#94A3B8]">{rows.length} ingredient{rows.length !== 1 ? 's' : ''}</span>
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1.5 text-secondary hover:text-on-secondary-container text-xs font-bold bg-brand-50 hover:bg-secondary-container px-3 py-1.5 rounded-lg transition-colors border border-brand-200"
        >
          <span className="material-symbols-outlined text-sm font-bold">add</span>
          Add Row
        </button>
      </div>
    </div>
  );
};

/* ─── Main Admin Products Page ─────────────────────────────────────────────── */
export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [media, setMedia] = useState([]);

  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [mediaTargetField, setMediaTargetField] = useState('imageUrl'); // 'imageUrl' | 'brochureUrl'
  const [mediaFilterTab, setMediaFilterTab] = useState('all'); // 'all' | 'image' | 'pdf'
  const [modalUploadError, setModalUploadError] = useState('');
  const [message, setMessage] = useState('');

  const initialForm = {
    id: null,
    name: '',
    category: { id: '' },
    description: '',
    detailedDescription: '',
    ingredients: '',
    usageInstructions: '',
    sideEffects: '',
    packSize: '',
    prescriptionType: '',
    therapeuticArea: '',
    storageConditions: '',
    licenseNumber: '',
    imageUrl: '',
    brochureUrl: '',
    isActive: true,
    isFeatured: false
  };

  const [formData, setFormData] = useState(initialForm);

  const loadProducts = async () => {
    try {
      const res = await fetchApi('/api/products');
      if (res.ok) setProducts(await res.json());
    } catch (e) { console.error(e); }
  };

  const loadCategories = async () => {
    try {
      const res = await fetchApi('/api/categories');
      if (res.ok) setCategories(await res.json());
    } catch (e) { console.error(e); }
  };

  const loadMedia = async () => {
    try {
      const res = await fetchApi('/api/media');
      if (res.ok) setMedia(await res.json());
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadProducts();
      loadCategories();
      loadMedia();
    });
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'categoryId') {
      setFormData({ ...formData, category: { id: value } });
    } else {
      setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
    }
  };

  const handleIngredientsChange = (val) => {
    setFormData(prev => ({ ...prev, ingredients: val }));
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!formData.name || !formData.name.trim()) {
      setMessage('Product name is required');
      return;
    }
    if (!formData.category || !formData.category.id) {
      setMessage('Please select a category');
      return;
    }

    setIsSubmitting(true);
    setMessage('');

    const method = isEditing ? 'PUT' : 'POST';
    const url = isEditing ? `/api/products/${formData.id}` : '/api/products';

    try {
      const response = await fetchApi(url, {
        method,
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        setMessage('Product saved successfully!');
        setFormData(initialForm);
        setIsEditing(false);
loadProducts();
      } else {
        const errorData = await response.json().catch(() => ({}));
        setMessage(errorData.error || errorData.message || 'Failed to save product.');
      }
    } catch (e) {
      console.error(e);
      setMessage('Error connecting to server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (product) => {
    setFormData({
      ...initialForm,
      ...product,
      brochureUrl: product.brochureUrl || '',
      imageUrl: product.imageUrl || ''
    });
    setIsEditing(true);
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      const res = await fetchApi(`/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setMessage('Product deleted successfully!');
        loadProducts();
      } else {
        const errorData = await res.json().catch(() => ({}));
        setMessage(errorData.error || errorData.message || 'Failed to delete product.');
      }
    } catch (e) {
      console.error(e);
      setMessage('Error connecting to server.');
    }
  };

  const selectMediaFile = (url) => {
    setFormData(prev => ({ ...prev, [mediaTargetField]: url }));
    setShowMediaModal(false);
  };

  const inputCls = "w-full px-4 py-2.5 bg-[#FAFBFD] border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors text-sm";
  const labelCls = "block text-xs font-semibold text-[#475569] uppercase tracking-wider mb-2";

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-primary mb-8 font-headline-lg">Manage Products</h1>

      {message && (
        <div className={`p-4 mb-6 rounded-xl border text-sm ${message.includes('successfully')
          ? 'bg-green-50 border-green-200 text-green-700'
          : 'bg-red-50 border-red-200 text-red-600'
          }`}>
          {message}
        </div>
      )}

      {/* Editor Card */}
      <div className="glass-panel bg-white p-6 md:p-8 rounded-2xl border border-[#E2E8F0] shadow-sm mb-8">
        <h2 className="text-lg font-bold text-primary mb-6 font-headline-md">{isEditing ? 'Edit Product' : 'Add New Product'}</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={labelCls}>Product Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={inputCls}
                required
                placeholder="e.g. Paracetamol 500mg"
              />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select
                name="categoryId"
                value={formData.category?.id || ''}
                onChange={handleChange}
                className={inputCls}
                required
              >
                <option value="">Select a category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div>
              <label className={labelCls}>Pack Size</label>
              <input
                type="text"
                name="packSize"
                value={formData.packSize || ''}
                onChange={handleChange}
                className={inputCls}
                placeholder="e.g. 10 x 10 Tablets"
              />
            </div>

            <div>
              <label className={labelCls}>Prescription status</label>
              <select name="prescriptionType" value={formData.prescriptionType || ''} onChange={handleChange} className={inputCls}>
                <option value="">Not stated (no badge shown)</option>
                {Object.entries(PRESCRIPTION_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Therapeutic area</label>
              <input type="text" name="therapeuticArea" list="therapeutic-areas" maxLength={255} value={formData.therapeuticArea || ''} onChange={handleChange} className={inputCls} placeholder="e.g. Cardiology" />
              <datalist id="therapeutic-areas">
                {[...new Set(products.map(p => p.therapeuticArea).filter(Boolean))].map(area => <option key={area} value={area} />)}
              </datalist>
            </div>
            <div>
              <label className={labelCls}>Storage conditions</label>
              <input type="text" name="storageConditions" maxLength={500} value={formData.storageConditions || ''} onChange={handleChange} className={inputCls} placeholder="e.g. Store below 25°C, protect from moisture" />
            </div>
            <div>
              <label className={labelCls}>Manufacturing licence no.</label>
              <input type="text" name="licenseNumber" maxLength={255} value={formData.licenseNumber || ''} onChange={handleChange} className={inputCls} placeholder="As printed on the label" />
            </div>

            {/* Image picker */}
            <div className="md:col-span-2 flex flex-col md:flex-row gap-4 items-end">
              <div className="grow w-full">
                <label className={labelCls}>Product Image URL</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    name="imageUrl"
                    value={formData.imageUrl || ''}
                    onChange={handleChange}
                    className={`${inputCls} font-mono flex-1`}
                    placeholder="/uploads/..."
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setMediaTargetField('imageUrl');
                      setMediaFilterTab('image');
                      setModalUploadError('');
                      setShowMediaModal(true);
                    }}
                    className="bg-[#EBF3F9] text-primary border border-primary/20 px-5 py-2.5 rounded-xl hover:bg-primary/10 transition-colors font-semibold text-xs shrink-0 select-none flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-sm">photo_library</span>
                    Browse Media
                  </button>
                </div>
              </div>
              {formData.imageUrl && (
                <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#E2E8F0] bg-white flex items-center justify-center shrink-0">
                  <img src={`${formData.imageUrl}`} alt="Preview" className="w-full h-full object-contain p-1" />
                </div>
              )}
            </div>

            {/* Brochure / Product Description Download Link Picker */}
            <div className="md:col-span-2">
              <label className={labelCls}>
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm text-accent-dark">picture_as_pdf</span>
                  Product Description Download Link / Brochure PDF URL
                </span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  name="brochureUrl"
                  value={formData.brochureUrl || ''}
                  onChange={handleChange}
                  className={`${inputCls} font-mono flex-1`}
                  placeholder="e.g. /uploads/product-brochure.pdf or https://drive.google.com/..."
                />
                <button
                  type="button"
                  onClick={() => {
                    setMediaTargetField('brochureUrl');
                    setMediaFilterTab('pdf');
                    setModalUploadError('');
                    setShowMediaModal(true);
                  }}
                  className="bg-[#EBF3F9] text-primary border border-primary/20 px-5 py-2.5 rounded-xl hover:bg-primary/10 transition-colors font-semibold text-xs shrink-0 select-none flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
                  Browse PDF
                </button>
              </div>
              <p className="text-[11px] text-[#94A3B8] mt-1.5">
                Upload or paste a link for downloading product details/brochure PDF. Users can download this file from product cards.
              </p>
            </div>

            {/* Short description */}
            <div className="md:col-span-2">
              <label className={labelCls}>Short Description</label>
              <textarea
                name="description"
                value={formData.description || ''}
                onChange={handleChange}
                rows="2"
                className={inputCls}
                placeholder="Brief summary shown on listings..."
              />
            </div>

            {/* Detailed description */}
            <div className="md:col-span-2">
              <label className={labelCls}>Detailed Description</label>
              <textarea
                name="detailedDescription"
                value={formData.detailedDescription || ''}
                onChange={handleChange}
                rows="4"
                className={inputCls}
                placeholder="Comprehensive description of product highlights..."
              />
            </div>

            {/* ── INGREDIENTS TABLE EDITOR ── */}
            <div className="md:col-span-2">
              <label className={labelCls}>
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm text-[#16A34A]">science</span>
                  Ingredients
                  <span className="text-[10px] text-[#94A3B8] normal-case font-normal tracking-normal">
                    (Ingredient · Strength · Purpose)
                  </span>
                </span>
              </label>
              <IngredientsTableEditor
                value={formData.ingredients}
                onChange={handleIngredientsChange}
              />
            </div>

            {/* Usage instructions */}
            <div>
              <label className={labelCls}>Usage Instructions</label>
              <textarea
                name="usageInstructions"
                value={formData.usageInstructions || ''}
                onChange={handleChange}
                rows="4"
                className={inputCls}
                placeholder={"Take as directed by the physician.\nSwallow the tablet with water.\nStore in a cool, dry place."}
              />
              <p className="text-[11px] text-[#94A3B8] mt-1.5">Each line becomes a separate instruction bullet in the popup.</p>
            </div>

            {/* Side effects */}
            <div>
              <label className={labelCls}>Side Effects &amp; Contraindications</label>
              <textarea
                name="sideEffects"
                value={formData.sideEffects || ''}
                onChange={handleChange}
                rows="4"
                className={inputCls}
                placeholder={"Drowsiness\nDry mouth\nNausea\nAllergic reactions (rare)"}
              />
              <p className="text-[11px] text-[#94A3B8] mt-1.5">Each line is shown as a bullet. Split across two columns in popup.</p>
            </div>

            {/* Checkboxes */}
            <div className="flex gap-6 pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer group">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                  className="w-4.5 h-4.5 accent-primary text-white border-[#CBD5E1] rounded"
                />
                <span className="text-sm font-semibold text-[#334155] group-hover:text-primary transition-colors">Active (Visible)</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer group">
                <input
                  type="checkbox"
                  name="isFeatured"
                  checked={formData.isFeatured}
                  onChange={handleChange}
                  className="w-4.5 h-4.5 accent-primary text-white border-[#CBD5E1] rounded"
                />
                <span className="text-sm font-semibold text-[#334155] group-hover:text-primary transition-colors">Featured Product</span>
              </label>
            </div>
          </div>

          <div className="flex gap-3 pt-6 border-t border-[#E2E8F0]">
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-primary hover:bg-primary/95 text-white px-8 py-3 rounded-xl font-semibold text-sm transition-colors shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? (isEditing ? 'Updating...' : 'Saving...') : (isEditing ? 'Update Product' : 'Save Product')}
            </button>
            {isEditing && (
              <button
                type="button"
                onClick={() => { setIsEditing(false); setFormData(initialForm); setMessage(''); }}
                className="bg-white border border-[#CBD5E1] text-[#475569] hover:bg-[#FAFBFD] px-6 py-3 rounded-xl font-semibold text-sm transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Products Table */}
      <div className="glass-panel bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-175">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] text-xs font-semibold uppercase tracking-wider">
                <th className="py-4 px-6 w-24">Image</th>
                <th className="py-4 px-6">Product Name</th>
                <th className="py-4 px-6">Category</th>
                <th className="py-4 px-6 text-center">Brochure PDF</th>
                <th className="py-4 px-6 text-center">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id} className="border-b border-[#F1F5F9] hover:bg-[#FAFBFD] transition-colors group">
                  <td className="py-3 px-6">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#CBD5E1] p-1 flex items-center justify-center">
                      {p.imageUrl ? (
                        <img src={`${p.imageUrl}`} alt={p.name} className="w-full h-full object-contain" />
                      ) : (
                        <span className="material-symbols-outlined text-[#64748B]">image</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-6 font-bold text-[#0F172A]">
                    {p.name}
                  </td>
                  <td className="py-3 px-6 text-[#475569] font-medium">{p.category?.name}</td>
                  <td className="py-3 px-6 text-center">
                    {p.brochureUrl ? (
                      <a
                        href={p.brochureUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 bg-accent-50 text-accent-dark border border-accent-200 px-2.5 py-1 rounded-full text-xs font-bold hover:bg-accent-dark hover:text-white transition-colors"
                        title={p.brochureUrl}
                      >
                        <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
                        PDF Link
                      </a>
                    ) : (
                      <span className="text-xs text-[#94A3B8] italic">None</span>
                    )}
                  </td>
                  <td className="py-3 px-6 text-center">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${p.isActive
                      ? 'bg-green-50 text-green-700 border border-green-200'
                      : 'bg-red-50 text-red-600 border border-red-200'
                      }`}>
                      {p.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="py-3 px-6 text-right space-x-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleEdit(p)}
                      className="text-secondary hover:text-secondary/80 font-semibold text-sm transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="text-red-500 hover:text-red-600 font-semibold text-sm transition-colors"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-[#64748B] font-medium">
                    No products found. Add your first product above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Media Selection Modal */}
      {showMediaModal && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-[#E2E8F0]">
            <div className="p-5 border-b border-[#E2E8F0] flex justify-between items-center bg-[#FAFBFD]">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Select {mediaTargetField === 'brochureUrl' ? 'Product Description PDF / File' : 'Product Image'}
                </h2>
                <p className="text-xs text-[#64748B]">Choose a file from your media library or upload a new file.</p>
              </div>
              <button
                onClick={() => { setModalUploadError(''); setShowMediaModal(false); }}
                className="text-[#64748B] hover:text-[#0F172A] p-1.5 rounded-full hover:bg-[#F1F5F9] transition-colors"
              >
                <span className="material-symbols-outlined block text-xl">close</span>
              </button>
            </div>

            {/* Upload & Filter Bar */}
            <div className="p-4 border-b border-[#E2E8F0] bg-white flex flex-wrap justify-between items-center gap-4">
              <label className="bg-primary hover:bg-primary/95 text-white px-5 py-2.5 rounded-xl cursor-pointer transition-colors inline-flex items-center gap-2 font-semibold text-xs shadow-sm">
                <span className="material-symbols-outlined text-sm">upload</span>
                Upload File (Image or PDF)
                <input
                  type="file"
                  multiple={false}
                  accept="image/*,.pdf,application/pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setModalUploadError('');
                    const fd = new FormData();
                    fd.append('file', file);
                    try {
                      const response = await fetchApi('/api/media/upload', {
                        method: 'POST',
                        body: fd,
                      });
                      if (response.ok) {
                        const newMedia = await response.json();
                        await loadMedia();
                        if (newMedia && newMedia.fileUrl) {
                          selectMediaFile(newMedia.fileUrl);
                        }
                      } else {
                        const errorData = await response.json().catch(() => ({}));
                        setModalUploadError(errorData.error || errorData.message || 'Failed to upload file.');
                      }
                    } catch (err) {
                      console.error('Upload failed', err);
                      setModalUploadError('Error connecting to server while uploading file.');
                    }
                  }}
                />
              </label>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 bg-[#FAFBFD] p-1 rounded-xl border border-[#CBD5E1]">
                <button
                  type="button"
                  onClick={() => setMediaFilterTab('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    mediaFilterTab === 'all' ? 'bg-primary text-white shadow-2xs' : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  All Files
                </button>
                <button
                  type="button"
                  onClick={() => setMediaFilterTab('image')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    mediaFilterTab === 'image' ? 'bg-primary text-white shadow-2xs' : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Images
                </button>
                <button
                  type="button"
                  onClick={() => setMediaFilterTab('pdf')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    mediaFilterTab === 'pdf' ? 'bg-primary text-white shadow-2xs' : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  PDF Documents
                </button>
              </div>

              {modalUploadError && (
                <div className="w-full p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold">
                  {modalUploadError}
                </div>
              )}
            </div>

            {/* Media Items Grid */}
            <div className="p-6 flex-1 overflow-y-auto bg-[#FAFBFD]">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {media
                  .filter(m => {
                    if (mediaFilterTab === 'image') return m.fileType?.startsWith('image/');
                    if (mediaFilterTab === 'pdf') return m.fileType === 'application/pdf' || m.fileName?.endsWith('.pdf');
                    return true;
                  })
                  .map(m => {
                    const isPdf = m.fileType === 'application/pdf' || m.fileName?.endsWith('.pdf');

                    return (
                      <div
                        key={m.id}
                        onClick={() => selectMediaFile(m.fileUrl)}
                        className="cursor-pointer border border-[#E2E8F0] hover:border-primary rounded-xl overflow-hidden group relative bg-white shadow-sm transition-all flex flex-col justify-between"
                      >
                        <div className="h-32 bg-[#FAFBFD] flex flex-col items-center justify-center p-3 text-center">
                          {isPdf ? (
                            <div className="flex flex-col items-center gap-1.5">
                              <span className="material-symbols-outlined text-4xl text-red-500">picture_as_pdf</span>
                              <span className="text-[11px] font-bold text-[#0F172A] line-clamp-2 break-all">{m.fileName}</span>
                            </div>
                          ) : (
                            <img src={`${m.fileUrl}`} alt={m.fileName} className="w-full h-full object-contain rounded-lg" />
                          )}
                        </div>

                        <div className="p-2 border-t border-[#F1F5F9] bg-white text-center">
                          <span className="text-[10px] font-semibold text-[#64748B] truncate block">{m.fileName}</span>
                        </div>

                        <div className="absolute inset-0 bg-[#0F172A]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="bg-white text-primary px-4 py-1.5 rounded-xl font-bold text-xs shadow-sm">
                            Select File
                          </span>
                        </div>
                      </div>
                    );
                  })}

                {media.length === 0 && (
                  <p className="col-span-full text-center py-12 text-[#64748B] font-medium">
                    No files found in media library. Upload a file above to begin.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
