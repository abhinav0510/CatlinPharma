"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { fetchApi } from '../../../utils/api';

/* ─── Helper: parse ingredients field ─────────────────────────────────────── */
const parseIngredients = (raw) => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (_) {}
  return raw.split(',').map(s => ({ name: s.trim(), strength: '', purpose: '' })).filter(r => r.name);
};

/* ─── Helper: parse side-effects text into two columns ────────────────────── */
const parseSideEffects = (text) => {
  const hasCustom = Boolean(text && text.trim());
  const lines = hasCustom
    ? text.split('\n').map(l => l.trim()).filter(Boolean)
    : ["Drowsiness", "Dry mouth", "Dizziness", "Nausea", "Allergic reactions (rare)"];
  
  if (lines.length === 0) {
    return { left: [], right: [] };
  }

  const mid = Math.ceil(lines.length / 2);
  return {
    left: lines.slice(0, mid),
    right: lines.slice(mid)
  };
};

/* ─── Helper: parse usage instructions into bullet list ───────────────────── */
const parseUsage = (text) => {
  if (!text) return [];
  return text.split('\n').map(l => l.trim()).filter(Boolean);
};

/* ─── Product Detail Modal (Redesigned Split Layout - Light Theme) ────────────────────── */
const ProductDetailModal = ({ product, onClose, categoryName = "Tablets" }) => {
  const [isFavorite, setIsFavorite] = useState(false);
  if (!product) return null;

  const ingredients = parseIngredients(product.ingredients);
  const { left: leftEffects, right: rightEffects } = parseSideEffects(product.sideEffects);
  const usageLines = parseUsage(product.usageInstructions);

  return (
    <div className="bg-white w-full max-w-230 rounded-[28px] relative z-10 flex flex-col shadow-2xl overflow-hidden border border-gray-100 max-h-[92vh]">
      
      {/* ── Main 2-Column Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-y-auto md:overflow-hidden min-h-0">
        
        {/* ── LEFT COLUMN: Light Ice-Green Mint Section ── */}
        <div className="md:col-span-5 bg-linear-to-b from-[#F2F9F5] via-[#EDF7F2] to-[#E5F3EC] p-6 md:p-7 flex flex-col justify-between relative overflow-hidden border-b md:border-b-0 md:border-r border-teal-100/60">
          
          {/* Top Row: Rx Badge + Floating Leaves Accent */}
          <div className="relative z-10 flex items-center justify-between">
            <span className="bg-white/90 backdrop-blur-sm border border-teal-200/80 text-[#0F766E] text-[11px] font-bold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-2xs">
              <span className="material-symbols-outlined text-sm text-[#0F766E]">verified_user</span>
              Rx Only
            </span>

            {/* Subtle Botanical Leaf Accent */}
            <div className="text-[#10B981] opacity-60 pointer-events-none">
              <span className="material-symbols-outlined text-4xl transform rotate-12">eco</span>
            </div>
          </div>

          {/* 3D Product Image Pedestal */}
          <div className="relative z-10 flex flex-col items-center justify-center my-3">
            <div className="relative w-full max-w-55 aspect-square flex items-center justify-center">
              {/* White 3D Pedestal Disc */}
              <div className="absolute bottom-2 w-48 h-10 bg-white/90 rounded-[100%] border border-teal-100 shadow-[0_10px_25px_rgba(16,185,129,0.12)] blur-[0.5px]" />
              
              {/* Product Image */}
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="relative z-10 max-h-43.75 object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.15)] transition-transform duration-500 hover:scale-105"
                />
              ) : (
                <div className="relative z-10 flex flex-col items-center justify-center text-teal-600/60">
                  <span className="material-symbols-outlined text-6xl">inventory_2</span>
                </div>
              )}
            </div>
          </div>

          {/* Title & Sub-Tag & Description */}
          <div className="relative z-10 space-y-2 mt-1">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-2xl font-black text-[#0F172A] leading-tight">
                {product.name}
              </h2>
              <button
                onClick={() => setIsFavorite(!isFavorite)}
                className="text-gray-400 hover:text-red-500 transition-colors p-1"
                aria-label="Favorite"
              >
                <span className={`material-symbols-outlined text-xl ${isFavorite ? 'text-red-500 fill-current' : ''}`}>
                  {isFavorite ? 'favorite' : 'favorite_border'}
                </span>
              </button>
            </div>

            {/* Sub-Category Pill Tag */}
            <span className="inline-block bg-[#E6F4EE] text-[#0D6E52] font-extrabold text-[11px] px-3 py-1 rounded-full border border-teal-200/60">
              {categoryName} Formulation
            </span>

            {/* Paragraph */}
            <p className="text-xs text-[#64748B] leading-relaxed line-clamp-3">
              {product.description || "Formulated to provide effective relief, reducing inflammation and supporting overall respiratory comfort."}
            </p>
          </div>

          <div className="my-3 border-t border-teal-200/50" />

          {/* Metadata Specs: Dosage Form & Pack Size */}
          <div className="relative z-10 space-y-3 mb-4">
            {/* Dosage Form */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#E6F4EE] border border-teal-200/60 flex items-center justify-center text-[#1D7A5F] shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-lg">description</span>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#1D7A5F] uppercase tracking-wider">DOSAGE FORM</p>
                <p className="text-xs font-extrabold text-[#0F172A] mt-0.5">{categoryName || 'Tablets'}</p>
              </div>
            </div>

            {/* Pack Size */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#E6F4EE] border border-teal-200/60 flex items-center justify-center text-[#1D7A5F] shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-lg">calendar_today</span>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#1D7A5F] uppercase tracking-wider">PACK SIZE</p>
                <p className="text-xs font-extrabold text-[#0F172A] mt-0.5">{product.packSize || '10 x 10 Tablets'}</p>
              </div>
            </div>
          </div>

          {/* Download Product Description CTA Button */}
          <div className="relative z-10">
            {product.brochureUrl ? (
              <a
                href={product.brochureUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-[#1D7A5F] hover:bg-[#15654E] text-white py-3 px-5 rounded-2xl flex items-center justify-between font-bold text-xs shadow-md shadow-teal-700/20 transition-all hover:-translate-y-px"
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">download</span>
                  Download Product Description
                </span>
                <span className="material-symbols-outlined text-base">open_in_new</span>
              </a>
            ) : (
              <div className="w-full bg-[#E6F4EE]/60 text-[#1D7A5F]/70 py-3 px-5 rounded-2xl flex items-center justify-between font-semibold text-xs border border-teal-200/50 cursor-not-allowed">
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">picture_as_pdf</span>
                  Product Description Unavailable
                </span>
                <span className="text-[10px] uppercase font-bold text-[#1D7A5F]/50">No PDF</span>
              </div>
            )}
          </div>

        </div>

        {/* ── RIGHT COLUMN: Stacked Light Cards ── */}
        <div className="md:col-span-7 bg-white p-6 md:p-7 overflow-y-auto flex flex-col justify-between relative space-y-4">
          
          {/* Top Close 'X' Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full border border-gray-200 hover:bg-gray-100 flex items-center justify-center text-gray-500 transition-colors z-20 shadow-2xs"
            aria-label="Close"
          >
            <span className="material-symbols-outlined text-base font-bold">close</span>
          </button>

          {/* Stacked Cards Container */}
          <div className="space-y-4 pt-2">

            {/* 1 · Detailed Description Card */}
            <div className="rounded-2xl border border-[#E2F2EB] bg-[#FAFDFB] p-4 shadow-2xs">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-[#E6F4EE] text-[#1D7A5F] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-lg">description</span>
                </div>
                <h3 className="text-xs font-extrabold text-[#1D7A5F] tracking-wider uppercase">DETAILED DESCRIPTION</h3>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed pl-11">
                {product.detailedDescription || product.description || "No detailed description available for this product."}
              </p>
            </div>

            {/* 2 · Side Effects & Contraindications Card */}
            <div className="rounded-2xl border border-[#DCE4FF] bg-[#F4F7FF] p-4 shadow-2xs">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-lg">error_outline</span>
                </div>
                <h3 className="text-xs font-extrabold text-[#1D4ED8] tracking-wider uppercase">SIDE EFFECTS &amp; CONTRAINDICATIONS</h3>
              </div>
              
              <div className="pl-11">
                {/* 2 Columns Bullet Points */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-[#334155] font-medium">
                  {leftEffects.length > 0 && (
                    <ul className="space-y-1.5">
                      {leftEffects.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}

                  {rightEffects.length > 0 && (
                    <ul className="space-y-1.5">
                      {rightEffects.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Sub Callout */}
                <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-2.5 flex items-center gap-2 text-[11px] text-secondary mt-3">
                  <span className="w-4 h-4 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center shrink-0">i</span>
                  <span className="italic font-medium">Consult your doctor if any severe reactions occur.</span>
                </div>
              </div>
            </div>

            {/* 3 · Ingredients Card */}
            <div className="rounded-2xl border border-[#E2F2EB] bg-[#FAFDFB] p-4 shadow-2xs">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-[#E6F4EE] text-[#1D7A5F] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-lg">science</span>
                </div>
                <h3 className="text-xs font-extrabold text-[#1D7A5F] tracking-wider uppercase">INGREDIENTS</h3>
              </div>
              
              <div className="pl-11">
                {/* Table */}
                <div className="rounded-xl border border-[#E6F4EE] overflow-hidden bg-white text-xs">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-[#E6F4EE] text-[#1D7A5F] font-bold text-[11px]">
                        <th className="py-2 px-3 text-left w-[42%]">Ingredient</th>
                        <th className="py-2 px-3 text-left w-[23%]">Strength</th>
                        <th className="py-2 px-3 text-left">Purpose</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ingredients.length > 0 ? (
                        ingredients.map((ing, idx) => (
                          <tr key={idx} className="border-t border-[#E6F4EE] text-[#334155]">
                            <td className="py-2 px-3 font-semibold">{ing.name}</td>
                            <td className="py-2 px-3 text-[#475569]">{ing.strength || '—'}</td>
                            <td className="py-2 px-3 text-[#475569]">{ing.purpose || '—'}</td>
                          </tr>
                        ))
                      ) : (
                        <>
                          <tr className="border-t border-[#E6F4EE] text-[#334155]">
                            <td className="py-2 px-3 font-semibold">Paracetamol</td>
                            <td className="py-2 px-3 text-[#475569]">500 mg</td>
                            <td className="py-2 px-3 text-[#475569]">Pain reliever &amp; reduces fever</td>
                          </tr>
                          <tr className="border-t border-[#E6F4EE] text-[#334155]">
                            <td className="py-2 px-3 font-semibold">Phenylephrine Hydrochloride</td>
                            <td className="py-2 px-3 text-[#475569]">5 mg</td>
                            <td className="py-2 px-3 text-[#475569]">Nasal decongestant</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 4 · Usage Instructions Card */}
            <div className="rounded-2xl border border-[#F3E8FF] bg-[#FAF5FF] p-4 shadow-2xs">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-lg">calendar_month</span>
                </div>
                <h3 className="text-xs font-extrabold text-[#7C3AED] tracking-wider uppercase">USAGE INSTRUCTIONS</h3>
              </div>
              
              <div className="pl-11 space-y-1.5 text-xs text-[#334155]">
                {usageLines.length > 0 ? (
                  usageLines.map((line, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <div className="w-4 h-4 rounded-full bg-[#7C3AED] text-white text-[10px] font-bold flex items-center justify-center mt-0.5 shrink-0">✓</div>
                      <span>{line}</span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="flex items-start gap-2">
                      <div className="w-4 h-4 rounded-full bg-[#7C3AED] text-white text-[10px] font-bold flex items-center justify-center mt-0.5 shrink-0">✓</div>
                      <span>Take as directed by the physician.</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-4 h-4 rounded-full bg-[#7C3AED] text-white text-[10px] font-bold flex items-center justify-center mt-0.5 shrink-0">✓</div>
                      <span>Swallow the tablet with water.</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-4 h-4 rounded-full bg-[#7C3AED] text-white text-[10px] font-bold flex items-center justify-center mt-0.5 shrink-0">✓</div>
                      <span>Store in a cool, dry place. Protect from direct sunlight and moisture.</span>
                    </div>
                  </>
                )}
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* ── BOTTOM LIGHT FOOTER BAR ── */}
      <div className="bg-white px-6 py-3 flex items-center justify-between border-t border-gray-100 z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[#E6F4EE] border border-teal-200/60 flex items-center justify-center text-[#1D7A5F] shrink-0">
            <span className="material-symbols-outlined text-sm">shield</span>
          </div>
          <p className="text-xs text-[#64748B] font-medium leading-tight">
            This information is for general guidance only.<br />
            Read the label carefully before use.
          </p>
        </div>
        
        <button
          onClick={onClose}
          className="border border-teal-600/40 text-[#1D7A5F] hover:bg-[#E6F4EE] px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
        >
          <span className="material-symbols-outlined text-sm">close</span>
          Close
        </button>
      </div>

    </div>
  );
};

/* ─── Category Page (Matching Screenshot Theme) ────────────────────────────── */
const CategoryPage = ({ params }) => {
  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState({});

  useEffect(() => {
    let isMounted = true;
    const loadCategoryAndProducts = async () => {
      const resolvedParams = await Promise.resolve(params);
      const slug = resolvedParams?.slug;
      if (!slug) return;

      if (isMounted) {
        setLoading(true);
        setError(false);
      }

      try {
        let currentCat = null;
        const catRes = await fetchApi('/api/categories');
        if (catRes.ok) {
          const cats = await catRes.json();
          const categoryList = Array.isArray(cats) ? cats : [];
          currentCat = categoryList.find(c => c?.slug === slug || c?.name?.toLowerCase() === slug.toLowerCase() || c?.slug?.toLowerCase() === slug.toLowerCase());
          if (currentCat) {
            if (isMounted) setCategory(currentCat);
          } else {
            if (isMounted) setCategory({
              name: slug.charAt(0).toUpperCase() + slug.slice(1),
              slug: slug,
              headline: slug.charAt(0).toUpperCase() + slug.slice(1),
              description: `Browse our comprehensive range of high-quality ${slug} formulated for better health outcomes.`
            });
          }
        } else {
          if (isMounted) setError(true);
        }

        const targetSlug = currentCat?.slug || slug;
        const prodRes = await fetchApi(`/api/products/category/${targetSlug}`);
        if (prodRes.ok) {
          const data = await prodRes.json();
          const productList = Array.isArray(data) ? data : [];
          if (isMounted) setProducts(productList.filter(p => p && p.isActive));
        }
      } catch (e) {
        console.error(e);
        if (isMounted) setError(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadCategoryAndProducts();
    return () => { isMounted = false; };
  }, [params]);

  const toggleFavorite = (productId, e) => {
    e.stopPropagation();
    setFavorites(prev => ({ ...prev, [productId]: !prev[productId] }));
  };

  const openProductModal = (prod) => {
    setSelectedProduct(prod);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setTimeout(() => setSelectedProduct(null), 300);
  };

  // Filter options
  const filterTabs = [
    { label: `All ${category?.name || ''}`, value: 'All', icon: 'grid_view' },
    { label: 'Vitamins & Supplements', value: 'Vitamins', icon: 'spa' },
    { label: 'Hormonal Care', value: 'Hormonal', icon: 'health_and_safety' },
    { label: 'Pain Relief', value: 'Pain', icon: 'medication' },
    { label: "Women's Health", value: 'Women', icon: 'science' },
    { label: 'Others', value: 'Others', icon: 'add_circle' },
  ];

  const filteredProducts = useMemo(() => {
    const safeProducts = Array.isArray(products) ? products : [];
    return safeProducts.filter(p => {
      if (!p) return false;
      const matchesSearch = !searchQuery || 
        p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.ingredients?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesFilter = selectedFilter === 'All' ||
        p.name?.toLowerCase().includes(selectedFilter.toLowerCase()) ||
        p.description?.toLowerCase().includes(selectedFilter.toLowerCase());

      return matchesSearch && matchesFilter;
    });
  }, [products, searchQuery, selectedFilter]);

  if (loading) {
    return (
      <div className="min-h-screen pt-25 flex justify-center items-center bg-[#F8FAFC]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1E7257]"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen pt-25 flex flex-col justify-center items-center bg-[#F8FAFC] px-4 text-center">
        <span className="material-symbols-outlined text-5xl text-gray-400 mb-3">cloud_off</span>
        <h2 className="text-xl font-bold text-[#0F172A] mb-2">Unable to load category</h2>
        <p className="text-xs text-[#64748B] mb-4">We encountered an issue fetching data for this category. Please try again.</p>
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2 bg-[#1E7257] text-white rounded-full text-xs font-bold shadow-sm hover:bg-[#155e46] transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  const categoryName = category?.name || 'Products';

  return (
    <div className="bg-[#F6F9FA] min-h-screen pt-22.5 pb-16 font-sans">
      <main className="max-w-350 mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── 1. HEADER HERO BANNER (Matching Screenshot Light Teal Theme) ── */}
        <div className="relative rounded-4xl bg-linear-to-r from-[#EBF7F9] via-[#E4F3F7] to-[#F1F8FA] p-8 md:p-12 mb-8 border border-white shadow-sm overflow-hidden flex flex-col md:flex-row justify-between items-center">
          
          {/* Subtle Background 3D Graphic Accents */}
          <div className="absolute right-0 top-0 bottom-0 w-1/2 pointer-events-none opacity-40 md:opacity-90 flex items-center justify-end">
            <div className="relative w-80 h-80">
              {/* Floating Pills 3D Graphics representation */}
              <div className="absolute top-4 right-12 w-28 h-28 bg-white/70 rounded-full blur-[1px] shadow-lg flex items-center justify-center transform rotate-12">
                <div className="w-24 h-12 bg-linear-to-r from-gray-100 to-white rounded-full border border-gray-200 shadow-inner flex items-center justify-center">
                  <div className="w-0.5 h-full bg-gray-300/60" />
                </div>
              </div>
              <div className="absolute bottom-8 right-36 w-16 h-16 bg-white/80 rounded-full blur-[1px] shadow-md transform -rotate-45 flex items-center justify-center">
                <div className="w-12 h-6 bg-linear-to-r from-gray-100 to-white rounded-full border border-gray-200" />
              </div>
              {/* Green Leaf Accent */}
              <div className="absolute top-2 right-4 text-[#10B981] opacity-70">
                <span className="material-symbols-outlined text-6xl">eco</span>
              </div>
            </div>
          </div>

          {/* Left Text Content */}
          <div className="relative z-10 max-w-175">
            {/* Top Category Badge */}
            <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-teal-100 shadow-2xs mb-4">
              <span className="material-symbols-outlined text-sm text-[#1E7257]">category</span>
              <span className="text-[11px] font-black text-[#64748B] tracking-wider uppercase">PRODUCT CATEGORY</span>
              <span className="bg-[#DCFCE7] text-[#15803D] text-[11px] font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider">
                {categoryName}
              </span>
            </div>

            {/* Category Title */}
            <h1 className="text-4xl md:text-5xl font-black text-[#0D304D] tracking-tight mb-2">
              {categoryName}
            </h1>

            {/* Short Green Line */}
            <div className="w-12 h-1 bg-[#10B981] rounded-full mb-3" />

            {/* Subtitle / Description */}
            <p className="text-sm md:text-base text-[#475569] font-medium leading-relaxed max-w-162.5">
              {category?.description || `Browse our comprehensive range of high-quality ${categoryName.toLowerCase()} formulated for better health outcomes.`}
            </p>
          </div>
        </div>

        {/* ── 2. FILTER TABS & SEARCH BAR ROW ── */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4 mb-8">
          
          {/* Sub-category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto w-full lg:w-auto pb-2 lg:pb-0 scrollbar-none">
            {filterTabs.map((tab, idx) => {
              const isActive = (idx === 0 && selectedFilter === 'All') || selectedFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => setSelectedFilter(tab.value)}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 shadow-2xs shrink-0 ${
                    isActive
                      ? 'bg-[#1E7257] text-white shadow-sm'
                      : 'bg-white text-[#475569] hover:bg-gray-50 border border-gray-200/80'
                  }`}
                >
                  <span className={`material-symbols-outlined text-base ${isActive ? 'text-white' : 'text-[#1E7257]'}`}>
                    {tab.icon}
                  </span>
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Bar Pill */}
          <div className="relative w-full lg:w-72 shrink-0">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${categoryName.toLowerCase()}...`}
              className="w-full bg-white border border-[#CBD5E1] rounded-full pl-11 pr-4 py-2.5 text-xs text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#1E7257] focus:ring-2 focus:ring-[#1E7257]/10 transition-all shadow-2xs"
            />
          </div>

        </div>

        {/* ── 3. PRODUCT CARDS GRID (3 Columns) ── */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-100 p-16 text-center shadow-2xs my-6">
            <div className="w-16 h-16 bg-[#F0FDF4] rounded-full flex items-center justify-center mx-auto mb-4 text-[#1E7257]">
              <span className="material-symbols-outlined text-3xl">inventory_2</span>
            </div>
            <h3 className="text-lg font-bold text-[#0F172A] mb-1">No products found</h3>
            <p className="text-xs text-[#64748B]">Try selecting a different filter or clearing your search term.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
            {filteredProducts.map(product => (
              <div
                key={product.id}
                className="bg-white rounded-3xl border border-gray-100 p-4 shadow-2xs hover:shadow-xl transition-all duration-300 group flex flex-col justify-between h-full relative"
              >
                {/* Image Stage Container */}
                <div className="bg-[#F1F5F9]/80 rounded-[20px] p-6 relative flex items-center justify-center min-h-55 overflow-hidden">
                  
                  {/* Top-Right 'Rx Only' Badge */}
                  <div className="bg-white/95 backdrop-blur-sm text-[#059669] text-[11px] font-extrabold px-3 py-1 rounded-full shadow-2xs flex items-center gap-1 absolute top-3 right-3 z-10 border border-emerald-100">
                    <span className="material-symbols-outlined text-xs">medical_services</span>
                    Rx Only
                  </div>

                  {/* Product Image */}
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="max-h-42.5 object-contain drop-shadow-md group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-gray-400">
                      <span className="material-symbols-outlined text-5xl">medication</span>
                    </div>
                  )}
                </div>

                {/* Content Section */}
                <div className="pt-4 pb-2 px-1 flex-1 flex flex-col justify-between">
                  
                  <div>
                    {/* Header Row: Title & Heart Favorite Icon */}
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="text-lg font-extrabold text-[#0F172A] group-hover:text-[#1E7257] transition-colors leading-snug">
                        {product.name}
                      </h3>
                      <button
                        onClick={(e) => toggleFavorite(product.id, e)}
                        className="text-gray-400 hover:text-red-500 transition-colors p-1"
                        aria-label="Favorite"
                      >
                        <span className={`material-symbols-outlined text-xl ${favorites[product.id] ? 'text-red-500 fill-current' : ''}`}>
                          {favorites[product.id] ? 'favorite' : 'favorite_border'}
                        </span>
                      </button>
                    </div>

                    {/* Subtitle / Formula description */}
                    <p className="text-xs text-[#64748B] font-medium leading-relaxed line-clamp-2 mb-4 min-h-9">
                      {product.description || "Formulated for targeted therapeutic care and superior efficacy."}
                    </p>
                  </div>

                  {/* Bottom Actions: View Details + Download Description Buttons */}
                  <div className="flex flex-col gap-2 mt-auto">
                    <button
                      onClick={() => openProductModal(product)}
                      className="w-full bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#166534] py-2.5 px-4 rounded-2xl flex items-center justify-between font-bold text-xs transition-all border border-[#DCFCE7] shadow-2xs group/btn"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-xl bg-[#DCFCE7] group-hover/btn:bg-[#BBF7D0] flex items-center justify-center text-[#15803D] transition-colors">
                          <span className="material-symbols-outlined text-sm">description</span>
                        </div>
                        <span>View Clinical Details</span>
                      </div>
                      <span className="material-symbols-outlined text-base group-hover/btn:translate-x-1 transition-transform">
                        arrow_forward
                      </span>
                    </button>

                    {product.brochureUrl ? (
                      <a
                        href={product.brochureUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-white hover:bg-gray-50 text-[#0D6E52] py-2 px-4 rounded-2xl flex items-center justify-between font-semibold text-[11px] transition-all border border-teal-200/80 shadow-2xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-sm text-[#0D6E52]">download</span>
                          <span>Download Product Description</span>
                        </div>
                        <span className="material-symbols-outlined text-xs">open_in_new</span>
                      </a>
                    ) : (
                      <div className="w-full bg-gray-50/50 text-[#94A3B8] py-2 px-4 rounded-2xl flex items-center justify-between font-medium text-[11px] border border-gray-200/50 select-none">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-sm text-gray-300">picture_as_pdf</span>
                          <span>Product Description</span>
                        </div>
                        <span className="text-[10px] text-gray-400">N/A</span>
                      </div>
                    )}
                  </div>

                </div>

              </div>
            ))}
          </div>
        )}

        {/* ── 4. BOTTOM 4-PILLAR FEATURE HIGHLIGHTS BAR (Matching Screenshot) ── */}
        <div className="bg-white rounded-[28px] border border-gray-100 p-6 md:p-8 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 my-8">
          
          {/* Pillar 1: Quality Assured */}
          <div className="flex items-center gap-4 p-2">
            <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center text-[#059669] shrink-0">
              <span className="material-symbols-outlined text-2xl">verified_user</span>
            </div>
            <div>
              <h4 className="text-xs font-black text-[#0F172A] uppercase tracking-wider mb-0.5">Quality Assured</h4>
              <p className="text-xs text-[#64748B] font-medium leading-snug">
                All our {categoryName.toLowerCase()} are manufactured under strict quality standards.
              </p>
            </div>
          </div>

          {/* Pillar 2: Scientifically Formulated */}
          <div className="flex items-center gap-4 p-2 border-t sm:border-t-0 sm:border-l border-gray-100 pt-4 sm:pt-0 sm:pl-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#166534] shrink-0">
              <span className="material-symbols-outlined text-2xl">eco</span>
            </div>
            <div>
              <h4 className="text-xs font-black text-[#0F172A] uppercase tracking-wider mb-0.5">Scientifically Formulated</h4>
              <p className="text-xs text-[#64748B] font-medium leading-snug">
                Evidence-based formulations for effective and safe results.
              </p>
            </div>
          </div>

          {/* Pillar 3: Advanced Manufacturing */}
          <div className="flex items-center gap-4 p-2 border-t lg:border-t-0 lg:border-l border-gray-100 pt-4 lg:pt-0 lg:pl-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#1D4ED8] shrink-0">
              <span className="material-symbols-outlined text-2xl">science</span>
            </div>
            <div>
              <h4 className="text-xs font-black text-[#0F172A] uppercase tracking-wider mb-0.5">Advanced Manufacturing</h4>
              <p className="text-xs text-[#64748B] font-medium leading-snug">
                State-of-the-art facilities and cutting-edge technology.
              </p>
            </div>
          </div>

          {/* Pillar 4: Better Health Outcomes */}
          <div className="flex items-center gap-4 p-2 border-t lg:border-t-0 lg:border-l border-gray-100 pt-4 lg:pt-0 lg:pl-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F0FDFA] border border-[#99F6E4] flex items-center justify-center text-[#0D9488] shrink-0">
              <span className="material-symbols-outlined text-2xl">groups</span>
            </div>
            <div>
              <h4 className="text-xs font-black text-[#0F172A] uppercase tracking-wider mb-0.5">Better Health Outcomes</h4>
              <p className="text-xs text-[#64748B] font-medium leading-snug">
                Committed to delivering products that improve lives.
              </p>
            </div>
          </div>

        </div>

      </main>

      {/* Modal Overlay */}
      <div
        className={`fixed inset-0 z-100 flex items-center justify-center p-4 transition-all duration-300 ${modalOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        style={{ backdropFilter: modalOpen ? 'blur(6px)' : 'none', backgroundColor: modalOpen ? 'rgba(5,13,30,0.65)' : 'transparent' }}
      >
        <div
          onClick={closeModal}
          className="absolute inset-0"
        />
        <div className={`relative z-10 w-full max-w-4xl transition-all duration-300 ${modalOpen ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-6 scale-95 opacity-0'}`}>
          <ProductDetailModal product={selectedProduct} onClose={closeModal} categoryName={categoryName} />
        </div>
      </div>
    </div>
  );
};

export default CategoryPage;
