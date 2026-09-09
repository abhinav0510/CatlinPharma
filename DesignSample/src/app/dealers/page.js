"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import HeaderNavbar from '../../components/HeaderNavbar';

export default function DealerNetworkPage() {
  const [dealers, setDealers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedState, setSelectedState] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [selectedDealer, setSelectedDealer] = useState(null);
  const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
  const [partnerSubmitted, setPartnerSubmitted] = useState(false);

  useEffect(() => {
    Promise.resolve().then(async () => {
      try {
        const res = await fetch('/api/dealers');
        if (res.ok) {
          const data = await res.json();
          setDealers(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error('Failed to load dealers', err);
      } finally {
        setLoading(false);
      }
    });
  }, []);

  // States & Cities options derived from dataset
  const statesList = useMemo(() => {
    return ['All', ...new Set(dealers.map(d => d.state).filter(Boolean))];
  }, [dealers]);

  const citiesList = useMemo(() => {
    return selectedState === 'All'
      ? ['All', ...new Set(dealers.map(d => d.city).filter(Boolean))]
      : ['All', ...new Set(dealers.filter(d => d.state === selectedState).map(d => d.city).filter(Boolean))];
  }, [dealers, selectedState]);

  // Regional counts computed dynamically
  const getRegion = (state) => {
    if (!state) return 'Other';
    const s = state.toLowerCase().trim();
    if (['delhi', 'new delhi', 'punjab', 'haryana', 'himachal', 'jammu', 'kashmir', 'uttar pradesh', 'rajasthan', 'uttarakhand', 'chandigarh'].some(x => s.includes(x))) return 'North';
    if (['karnataka', 'tamil nadu', 'telangana', 'andhra', 'kerala', 'puducherry'].some(x => s.includes(x))) return 'South';
    if (['west bengal', 'bihar', 'odisha', 'jharkhand', 'assam', 'tripura', 'meghalaya', 'manipur', 'nagaland', 'sikkim', 'arunachal', 'mizoram'].some(x => s.includes(x))) return 'East';
    if (['maharashtra', 'gujarat', 'goa', 'madhya pradesh', 'chhattisgarh'].some(x => s.includes(x))) return 'West';
    return 'Other';
  };

  const northCount = dealers.filter(d => getRegion(d.state) === 'North').length;
  const southCount = dealers.filter(d => getRegion(d.state) === 'South').length;
  const eastCount = dealers.filter(d => getRegion(d.state) === 'East').length;
  const westCount = dealers.filter(d => getRegion(d.state) === 'West').length;

  // Filter Dealers
  const filteredDealers = useMemo(() => {
    return dealers.filter(dealer => {
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        dealer.name?.toLowerCase().includes(term) ||
        dealer.city?.toLowerCase().includes(term) ||
        dealer.state?.toLowerCase().includes(term) ||
        dealer.address?.toLowerCase().includes(term) ||
        dealer.dealerCode?.toLowerCase().includes(term) ||
        dealer.contactPerson?.toLowerCase().includes(term);

      const matchesState = selectedState === 'All' || dealer.state === selectedState;
      const matchesCity = selectedCity === 'All' || dealer.city === selectedCity;

      return matchesSearch && matchesState && matchesCity;
    });
  }, [dealers, searchTerm, selectedState, selectedCity]);

  const handleReset = () => {
    setSearchTerm('');
    setSelectedState('All');
    setSelectedCity('All');
  };

  const handlePartnerSubmit = (e) => {
    e.preventDefault();
    setPartnerSubmitted(true);
    setTimeout(() => {
      setPartnerSubmitted(false);
      setIsPartnerModalOpen(false);
    }, 2500);
  };

  return (
    <div className="bg-[#F8FCFD] min-h-screen font-body-md text-[#526780] relative">
      
      {/* Navigation Navbar */}
      <HeaderNavbar />

      {/* Main Page Container */}
      <main className="max-w-360 mx-auto px-6 md:px-12 pt-4 pb-20 space-y-12">
        
        {/* HERO SECTION */}
        <section className="relative rounded-[2.5rem] bg-linear-to-br from-[#F9FDFD] via-[#EEF8FA] to-[#E5F5F3] p-8 md:p-12 lg:p-14 overflow-hidden border border-[#20B8B0]/20 shadow-sm">
          
          {/* Subtle Ambient Background Highlight */}
          <div className="absolute top-0 right-0 w-[55%] h-[80%] bg-[radial-gradient(ellipse_at_80%_30%,rgba(32,184,176,0.08)_0%,transparent_60%)] pointer-events-none z-0" />
          
          {/* Top Center Subtle Dotted Grid Matrix */}
          <div className="absolute top-6 left-[46%] -translate-x-1/2 opacity-25 pointer-events-none z-0 hidden md:block">
            <svg width="140" height="50" viewBox="0 0 140 50" fill="none">
              {[0, 1, 2, 3, 4].map(row =>
                [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(col => (
                  <circle
                    key={`${row}-${col}`}
                    cx={8 + col * 11}
                    cy={6 + row * 9}
                    r="1.3"
                    fill="#20B8B0"
                  />
                ))
              )}
            </svg>
          </div>

          <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-center justify-between relative z-10 w-full">
            
            {/* LEFT CONTENT (52-55%) */}
            <div className="w-full lg:w-[54%] space-y-6 min-w-0">
              
              {/* Breadcrumb */}
              <nav className="flex items-center gap-2 text-xs font-semibold">
                <Link href="/" className="text-[#64748B] hover:text-[#20B8B0] transition-colors">Home</Link>
                <span className="text-[#94A3B8]">&gt;</span>
                <span className="text-[#20B8B0]">Dealers</span>
              </nav>

              {/* Title */}
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-[#10243F] leading-[1.1] tracking-tight w-full">
                Our Trusted <br />
                <span className="bg-linear-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] bg-clip-text text-transparent">
                  Dealer Network
                </span>
              </h1>

              {/* Decorative Accent Line */}
              <div className="w-12 h-1 bg-[#20B8B0] rounded-full my-3" />

              {/* Subtitle Description */}
              <p className="w-full text-sm md:text-base text-[#475569] leading-relaxed max-w-xl">
                Our dealers play a vital role in ensuring the availability and timely delivery of Catlin&apos;s high-quality pharmaceutical products across the country.
              </p>

              {/* THREE FEATURE ITEMS ROW */}
              <div className="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-5 md:gap-6 border-t border-[#20B8B0]/15">
                
                {/* 1. Trusted Partners */}
                <div className="flex flex-col space-y-2.5 sm:pr-4 sm:border-r sm:border-slate-200/60">
                  <div className="w-11 h-11 rounded-2xl bg-[#EAF8F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-2xl">verified_user</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-[#10243F]">Trusted Partners</h4>
                    <p className="text-xs text-[#64748B] leading-snug mt-1">Working with verified and reliable distributors.</p>
                  </div>
                </div>

                {/* 2. Widespread Reach */}
                <div className="flex flex-col space-y-2.5 sm:px-4 sm:border-r sm:border-slate-200/60">
                  <div className="w-11 h-11 rounded-2xl bg-[#EAF8F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-2xl">local_shipping</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-[#10243F]">Widespread Reach</h4>
                    <p className="text-xs text-[#64748B] leading-snug mt-1">Extensive network ensuring nationwide availability.</p>
                  </div>
                </div>

                {/* 3. Quality Commitment */}
                <div className="flex flex-col space-y-2.5 sm:pl-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#EAF8F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-2xl">workspace_premium</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-[#10243F]">Quality Commitment</h4>
                    <p className="text-xs text-[#64748B] leading-snug mt-1">Delivering Catlin&apos;s promise of quality and trust.</p>
                  </div>
                </div>

              </div>

            </div>

            {/* RIGHT ABSTRACT NETWORK VISUAL PANEL (45-48%) */}
            <div className="w-full lg:w-[46%] flex justify-center lg:justify-end relative min-w-0">
              <div className="relative w-full max-w-120 aspect-4/3 bg-linear-to-br from-[#EEF9F8] via-[#EAF7F6] to-[#E1F3F1] rounded-4xl p-6 border border-[#20B8B0]/20 shadow-xs flex items-center justify-center overflow-hidden">
                
                {/* Abstract Dealer Network Visualization SVG */}
                <div className="relative w-full h-full flex items-center justify-center select-none">
                  <svg viewBox="0 0 400 320" className="w-full h-full">
                    {/* Concentric Radar Rings */}
                    <circle cx="200" cy="145" r="45" fill="none" stroke="#20B8B0" strokeWidth="1" opacity="0.15" />
                    <circle cx="200" cy="145" r="85" fill="none" stroke="#20B8B0" strokeWidth="1" opacity="0.20" />
                    <circle cx="200" cy="145" r="125" fill="none" stroke="#20B8B0" strokeWidth="1" opacity="0.15" />
                    
                    {/* Dashed Network Connection Lines */}
                    <line x1="200" y1="145" x2="200" y2="45" stroke="#20B8B0" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.45" />
                    <line x1="200" y1="145" x2="280" y2="75" stroke="#20B8B0" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.45" />
                    <line x1="200" y1="145" x2="320" y2="145" stroke="#20B8B0" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.45" />
                    <line x1="200" y1="145" x2="295" y2="215" stroke="#20B8B0" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.45" />
                    <line x1="200" y1="145" x2="185" y2="235" stroke="#20B8B0" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.45" />
                    <line x1="200" y1="145" x2="85" y2="145" stroke="#20B8B0" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.45" />
                    <line x1="200" y1="145" x2="115" y2="75" stroke="#20B8B0" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.45" />
                    <line x1="200" y1="145" x2="125" y2="205" stroke="#20B8B0" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.45" />
                  </svg>

                  {/* Central Node */}
                  <div className="absolute left-[50%] top-[45.3%] -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-linear-to-r from-[#20B8B0] to-[#238EDB] text-white shadow-lg shadow-teal-500/25 flex items-center justify-center z-10">
                    <span className="material-symbols-outlined text-2xl">groups</span>
                  </div>

                  {/* Surrounding Nodes */}
                  <div className="absolute left-[50%] top-[14.0%] -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#20B8B0]/40 text-[#20B8B0] shadow-xs flex items-center justify-center z-10">
                    <span className="material-symbols-outlined text-base">person</span>
                  </div>
                  <div className="absolute left-[70.0%] top-[23.4%] -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#20B8B0]/40 text-[#20B8B0] shadow-xs flex items-center justify-center z-10">
                    <span className="material-symbols-outlined text-base">person</span>
                  </div>
                  <div className="absolute left-[80.0%] top-[45.3%] -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#20B8B0]/40 text-[#20B8B0] shadow-xs flex items-center justify-center z-10">
                    <span className="material-symbols-outlined text-base">person</span>
                  </div>
                  <div className="absolute left-[73.7%] top-[67.2%] -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#20B8B0]/40 text-[#20B8B0] shadow-xs flex items-center justify-center z-10">
                    <span className="material-symbols-outlined text-base">person</span>
                  </div>
                  <div className="absolute left-[46.2%] top-[73.4%] -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#20B8B0]/40 text-[#20B8B0] shadow-xs flex items-center justify-center z-10">
                    <span className="material-symbols-outlined text-base">person</span>
                  </div>
                  <div className="absolute left-[21.2%] top-[45.3%] -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#20B8B0]/40 text-[#20B8B0] shadow-xs flex items-center justify-center z-10">
                    <span className="material-symbols-outlined text-base">person</span>
                  </div>
                  <div className="absolute left-[28.7%] top-[23.4%] -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#20B8B0]/40 text-[#20B8B0] shadow-xs flex items-center justify-center z-10">
                    <span className="material-symbols-outlined text-base">person</span>
                  </div>
                  <div className="absolute left-[31.2%] top-[64.0%] -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#20B8B0]/40 text-[#20B8B0] shadow-xs flex items-center justify-center z-10">
                    <span className="material-symbols-outlined text-base">person</span>
                  </div>
                </div>

                {/* Floating Bottom-Right Badge */}
                <div className="absolute bottom-5 right-5 bg-white/95 backdrop-blur-md p-3.5 px-4 rounded-2xl shadow-xl border border-white flex items-center gap-3.5 max-w-60 z-20">
                  <div className="w-10 h-10 rounded-xl bg-[#EAF8F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">verified_user</span>
                  </div>
                  <div>
                    <h4 className="text-xs font-extrabold text-[#10243F]">Trusted Partners</h4>
                    <p className="text-[10px] text-[#64748B] leading-snug mt-0.5">Powering healthcare together across India.</p>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </section>

        {/* SEARCH, FILTER & STATISTICS BAR */}
        <section className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgba(16,36,63,0.06)] border border-[#20B8B0]/14 space-y-6">
          
          {/* Top Search Controls */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            
            {/* Search Input */}
            <div className="md:col-span-5 relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#20B8B0] text-xl">
                search
              </span>
              <input
                type="text"
                placeholder="Search by dealer name, city or state..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-white border border-[#DCECEF] rounded-xl text-sm text-[#526780] placeholder:text-[#64748B] focus:outline-none focus:border-[#20B8B0] transition-colors"
              />
            </div>

            {/* State Dropdown */}
            <div className="md:col-span-3">
              <select
                value={selectedState}
                onChange={(e) => {
                  setSelectedState(e.target.value);
                  setSelectedCity('All');
                }}
                className="w-full px-4 py-3 bg-white border border-[#DCECEF] rounded-xl text-sm text-[#526780] focus:outline-none focus:border-[#20B8B0] transition-colors cursor-pointer"
              >
                <option value="All">All States</option>
                {statesList.filter(s => s !== 'All').map((state) => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>

            {/* City Dropdown */}
            <div className="md:col-span-2">
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-[#DCECEF] rounded-xl text-sm text-[#526780] focus:outline-none focus:border-[#20B8B0] transition-colors cursor-pointer"
              >
                <option value="All">All Cities</option>
                {citiesList.filter(c => c !== 'All').map((city) => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>

            {/* Action Buttons */}
            <div className="md:col-span-2 flex items-center gap-2">
              <button
                type="button"
                className="w-full py-3 bg-linear-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] hover:opacity-95 text-white rounded-xl font-bold text-xs tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">search</span>
                <span>Search</span>
              </button>

              {(searchTerm || selectedState !== 'All' || selectedCity !== 'All') && (
                <button
                  onClick={handleReset}
                  className="px-3 py-3 text-[#526780] hover:text-[#20B8B0] text-xs font-semibold flex items-center gap-1 bg-gray-50 hover:bg-[#EEF8FA] rounded-xl transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">restart_alt</span>
                  <span>Reset</span>
                </button>
              )}
            </div>

          </div>

          {/* Bottom Statistics Line */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            
            {/* Total Count */}
            <div className="flex items-center gap-3">
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider">Total Dealers</span>
                <span className="text-3xl font-extrabold bg-linear-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] bg-clip-text text-transparent">
                  {filteredDealers.length}
                </span>
              </div>
            </div>

            {/* Regional Breakdown Pills */}
            <div className="flex flex-wrap items-center gap-4">
              
              <div className="flex items-center gap-2.5 px-4 py-2 bg-[#F8FCFD] border border-[#DCECEF] rounded-2xl">
                <div className="w-8 h-8 rounded-full bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-sm font-bold">explore</span>
                </div>
                <div className="flex flex-col text-xs leading-tight">
                  <span className="font-bold text-[#10243F]">North</span>
                  <span className="text-[11px] text-[#526780]">{northCount} Dealers</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 px-4 py-2 bg-[#F8FCFD] border border-[#DCECEF] rounded-2xl">
                <div className="w-8 h-8 rounded-full bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-sm font-bold">sprout</span>
                </div>
                <div className="flex flex-col text-xs leading-tight">
                  <span className="font-bold text-[#10243F]">South</span>
                  <span className="text-[11px] text-[#526780]">{southCount} Dealers</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 px-4 py-2 bg-[#F8FCFD] border border-[#DCECEF] rounded-2xl">
                <div className="w-8 h-8 rounded-full bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-sm font-bold">wb_sunny</span>
                </div>
                <div className="flex flex-col text-xs leading-tight">
                  <span className="font-bold text-[#10243F]">East</span>
                  <span className="text-[11px] text-[#526780]">{eastCount} Dealers</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 px-4 py-2 bg-[#F8FCFD] border border-[#DCECEF] rounded-2xl">
                <div className="w-8 h-8 rounded-full bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-sm font-bold">public</span>
                </div>
                <div className="flex flex-col text-xs leading-tight">
                  <span className="font-bold text-[#10243F]">West</span>
                  <span className="text-[11px] text-[#526780]">{westCount} Dealers</span>
                </div>
              </div>

            </div>

          </div>

        </section>

        {/* DEALER CARDS GRID SECTION */}
        <section className="space-y-6">
          
          {/* Section Header & View Toggle */}
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-extrabold text-[#10243F]">
              All Dealers
            </h2>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-xs text-[#526780]">
                <span>Sort by:</span>
                <select className="bg-white border border-[#DCECEF] text-[#10243F] font-semibold rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-[#20B8B0]">
                  <option>Dealer Name (A - Z)</option>
                  <option>City Name (A - Z)</option>
                  <option>Rating (High to Low)</option>
                </select>
              </div>

              <div className="flex items-center bg-white border border-[#DCECEF] rounded-lg p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-md text-xs flex items-center ${viewMode === 'grid' ? 'bg-[#EAF9F6] text-[#20B8B0]' : 'text-[#64748B]'}`}
                  aria-label="Grid View"
                >
                  <span className="material-symbols-outlined text-base">grid_view</span>
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-md text-xs flex items-center ${viewMode === 'list' ? 'bg-[#EAF9F6] text-[#20B8B0]' : 'text-[#64748B]'}`}
                  aria-label="List View"
                >
                  <span className="material-symbols-outlined text-base">format_list_bulleted</span>
                </button>
              </div>
            </div>
          </div>

          {/* Cards Grid */}
          {loading ? (
            <div className="bg-white rounded-3xl p-16 text-center border border-[#E3F0F2]">
              <div className="w-10 h-10 border-3 border-[#20B8B0]/30 border-t-[#20B8B0] rounded-full animate-spin mx-auto mb-3"></div>
              <p className="text-sm font-semibold text-[#10243F]">Loading dealer network...</p>
            </div>
          ) : filteredDealers.length > 0 ? (
            <div className={viewMode === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" : "space-y-4"}>
              {filteredDealers.map((dealer) => (
                <div
                  key={dealer.id}
                  className="bg-white rounded-[18px] border border-[#E3F0F2] p-6 shadow-[0_6px_24px_rgba(16,36,63,0.05)] hover:shadow-lg hover:border-[#20B8B0]/40 transition-all duration-300 flex flex-col justify-between space-y-4 group"
                >
                  
                  {/* Card Top Header */}
                  <div className="flex items-start justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <span className="material-symbols-outlined text-2xl">storefront</span>
                    </div>

                    <button
                      onClick={() => setSelectedDealer(dealer)}
                      className="text-[#64748B] hover:text-[#10243F] p-1 rounded-full hover:bg-slate-50"
                      aria-label="Options"
                    >
                      <span className="material-symbols-outlined text-lg">more_vert</span>
                    </button>
                  </div>

                  {/* Dealer Name */}
                  <div>
                    <h3 className="text-base font-extrabold text-[#10243F] group-hover:text-[#20B8B0] transition-colors line-clamp-1">
                      {dealer.name}
                    </h3>
                    <span className="inline-block mt-1 px-2.5 py-0.5 bg-[#E8F8F1] text-[#159A73] text-[10px] font-bold rounded-full border border-[#45C99A]/20">
                      {dealer.category || (dealer.dealerCode ? `Partner (${dealer.dealerCode})` : 'Authorised Dealer')}
                    </span>
                  </div>

                  {/* Details List */}
                  <div className="space-y-2 text-xs text-[#526780] pt-2 border-t border-slate-50">
                    
                    {/* Location */}
                    <div className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-base text-[#20B8B0] shrink-0 mt-0.5">
                        location_on
                      </span>
                      <span className="line-clamp-1">{dealer.city}, {dealer.state}</span>
                    </div>

                    {/* Phone */}
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-base text-[#20B8B0] shrink-0">
                        call
                      </span>
                      <span>{dealer.phone || dealer.mobileNumber || 'Contact Office'}</span>
                    </div>

                    {/* Email */}
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-base text-[#20B8B0] shrink-0">
                        mail
                      </span>
                      <span className="line-clamp-1">{dealer.email}</span>
                    </div>

                  </div>

                  {/* View Details Outlined Button */}
                  <div className="pt-2">
                    <button
                      onClick={() => setSelectedDealer(dealer)}
                      className="w-full py-2.5 px-4 rounded-xl border border-[#A9E4D4] text-[#159A73] hover:bg-[#45C99A] hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer shadow-2xs"
                    >
                      <span>View Details</span>
                      <span className="material-symbols-outlined text-sm font-bold">arrow_forward</span>
                    </button>
                  </div>

                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-12 text-center border border-[#E3F0F2]">
              <span className="material-symbols-outlined text-5xl text-[#20B8B0] mb-3">
                {dealers.length === 0 ? 'storefront' : 'search_off'}
              </span>
              <h3 className="text-lg font-bold text-[#10243F]">
                {dealers.length === 0 ? 'No Authorized Dealers Registered Yet' : 'No dealers match your search'}
              </h3>
              <p className="text-sm text-[#526780] mt-1 max-w-md mx-auto">
                {dealers.length === 0
                  ? 'Our authorized distribution network is currently being updated. Interested pharmaceutical stockists and distribution partners can apply below.'
                  : 'Try resetting your search query or state/city filter to locate partners.'}
              </p>
              {dealers.length === 0 ? (
                <button
                  onClick={() => setIsPartnerModalOpen(true)}
                  className="mt-4 px-6 py-2.5 bg-linear-to-r from-[#45C99A] to-[#20B8B0] text-white font-bold text-xs rounded-xl hover:opacity-95 transition-all shadow-sm cursor-pointer"
                >
                  Become a Partner
                </button>
              ) : (
                <button
                  onClick={handleReset}
                  className="mt-4 px-6 py-2.5 bg-[#20B8B0] text-white font-bold text-xs rounded-xl hover:bg-[#159A73] transition-colors cursor-pointer"
                >
                  Reset Search
                </button>
              )}
            </div>
          )}

          {/* Pagination */}
          {!loading && filteredDealers.length > 0 && (
            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100">
              <span className="text-xs text-[#64748B]">
                Showing 1 to {filteredDealers.length} of {dealers.length} dealers
              </span>

              <div className="flex items-center gap-1.5">
                <button className="w-9 h-9 rounded-xl border border-[#DCECEF] bg-white text-[#526780] hover:border-[#20B8B0] flex items-center justify-center text-xs font-semibold">
                  &lt;
                </button>
                <button className="w-9 h-9 rounded-xl bg-linear-to-r from-[#45C99A] to-[#20B8B0] text-white flex items-center justify-center text-xs font-bold shadow-xs">
                  1
                </button>
                <button className="w-9 h-9 rounded-xl border border-[#DCECEF] bg-white text-[#526780] hover:border-[#20B8B0] flex items-center justify-center text-xs font-semibold">
                  &gt;
                </button>
              </div>
            </div>
          )}

        </section>

        {/* "BECOME A CATLIN DEALER" BANNER CTA */}
        <section className="relative rounded-[2.5rem] bg-linear-to-r from-[#EAF9F5] via-[#EEF8FA] to-[#E7F4FB] p-8 md:p-12 border border-white shadow-md overflow-hidden">
          
          {/* Subtle Decorative Waves */}
          <div className="absolute inset-0 pointer-events-none opacity-30 z-0">
            <svg viewBox="0 0 1000 300" className="w-full h-full object-cover">
              <path d="M 0,150 Q 250,50 500,150 T 1000,150" stroke="#45C99A" strokeWidth="2" fill="none" opacity="0.4" />
              <path d="M 0,200 Q 300,100 600,200 T 1200,200" stroke="#238EDB" strokeWidth="2" fill="none" opacity="0.3" />
            </svg>
          </div>

          <div className="flex flex-col lg:flex-row gap-8 items-center justify-between relative z-10 w-full">
            
            {/* Left Image Card */}
            <div className="w-full lg:w-5/12 flex justify-center min-w-0">
              <div className="relative w-full max-w-95 aspect-16/10 rounded-3xl overflow-hidden border-2 border-white shadow-lg">
                <img
                  src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?q=80&w=800&auto=format&fit=crop"
                  alt="Become a Catlin Dealer Partnership"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-[#10243F]/40 to-transparent" />
              </div>
            </div>

            {/* Right Text & CTA */}
            <div className="w-full lg:w-7/12 space-y-4 min-w-0">
              <h2 className="text-3xl md:text-4xl font-extrabold text-[#10243F] tracking-tight w-full">
                Become a Catlin Dealer
              </h2>
              <p className="w-full text-sm md:text-base text-[#526780] leading-relaxed max-w-xl">
                Join our growing network of trusted partners and help us bring quality healthcare to every corner of India.
              </p>
              
              <div className="pt-2">
                <button
                  onClick={() => setIsPartnerModalOpen(true)}
                  className="h-13 pl-7 pr-2 bg-linear-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] hover:opacity-95 text-white rounded-full font-bold text-xs tracking-widest inline-flex items-center gap-5 shadow-lg shadow-teal-500/20 hover:shadow-xl hover:-translate-y-0.5 transition-all group cursor-pointer"
                >
                  <span>PARTNER WITH US</span>
                  <span className="w-9 h-9 rounded-full bg-white text-[#20B8B0] flex items-center justify-center shadow-xs group-hover:scale-105 transition-all">
                    <span className="material-symbols-outlined text-base font-bold">arrow_forward</span>
                  </span>
                </button>
              </div>
            </div>

          </div>
        </section>

        {/* FOOTER & SUPPORT INFO BAR */}
        <footer className="bg-[#F8FCFD] rounded-3xl border border-[#E2EEF1] p-8 md:p-12 space-y-8">
          
          {/* Top 4 Info Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            
            {/* 1. Dealer Support */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0 border border-teal-100">
                <span className="material-symbols-outlined text-2xl">support_agent</span>
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-[#10243F]">Dealer Support</h4>
                <p className="text-xs text-[#526780]">+91 120 456 7890</p>
                <p className="text-xs text-[#64748B]">dealersupport@catlin.in</p>
              </div>
            </div>

            {/* 2. Working Hours */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0 border border-teal-100">
                <span className="material-symbols-outlined text-2xl">schedule</span>
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-[#10243F]">Working Hours</h4>
                <p className="text-xs text-[#526780]">Mon - Sat: 9:00 AM - 6:00 PM</p>
                <p className="text-xs text-[#64748B]">Sunday: Closed</p>
              </div>
            </div>

            {/* 3. Download Brochure */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0 border border-teal-100">
                <span className="material-symbols-outlined text-2xl">download</span>
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-[#10243F]">Download Brochure</h4>
                <p className="text-xs text-[#526780]">View or download our product catalog.</p>
              </div>
            </div>

            {/* 4. Corporate Office */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0 border border-teal-100">
                <span className="material-symbols-outlined text-2xl">location_city</span>
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-[#10243F]">Corporate Office</h4>
                <p className="text-xs text-[#526780]">Catlin Pharmaceuticals Pvt. Ltd.</p>
                <p className="text-xs text-[#64748B]">Noida, Uttar Pradesh, India</p>
              </div>
            </div>

          </div>

          {/* Bottom Copyright & Links */}
          <div className="pt-6 border-t border-[#E2EEF1] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
            <p>&copy; 2024 Catlin Pharmaceuticals Pvt. Ltd. All Rights Reserved.</p>
            <div className="flex items-center gap-6">
              <a href="#" className="hover:text-[#20B8B0]">Privacy Policy</a>
              <a href="#" className="hover:text-[#20B8B0]">Terms &amp; Conditions</a>
            </div>
          </div>

        </footer>

      </main>

      {/* DEALER DETAIL MODAL */}
      {selectedDealer && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl border border-[#E3F0F2] w-[92%] max-w-130 p-6 md:p-8 shadow-2xl space-y-6 relative my-auto animate-in fade-in zoom-in duration-200 shrink-0">
            
            <button
              onClick={() => setSelectedDealer(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-[#10243F] p-2 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>

            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-3xl">storefront</span>
              </div>
              <div>
                <span className="px-2.5 py-0.5 bg-[#E8F8F1] text-[#159A73] text-[10px] font-bold rounded-full border border-[#45C99A]/20">
                  {selectedDealer.category || (selectedDealer.dealerCode ? `Partner (${selectedDealer.dealerCode})` : 'Authorised Dealer')}
                </span>
                <h3 className="text-xl font-extrabold text-[#10243F] mt-1">{selectedDealer.name}</h3>
                <p className="text-xs text-[#64748B]">{selectedDealer.city}, {selectedDealer.state}{selectedDealer.pincode ? ` - ${selectedDealer.pincode}` : ''}</p>
              </div>
            </div>

            <div className="space-y-3 bg-[#F8FCFD] p-4 rounded-2xl border border-[#E2EEF1] text-xs text-[#526780]">
              <div>
                <span className="font-bold text-[#10243F] block mb-0.5">Address:</span>
                <p>{selectedDealer.address}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <div>
                  <span className="font-bold text-[#10243F] block mb-0.5">Contact Person:</span>
                  <p>{selectedDealer.contactPerson || 'Authorized Representative'}</p>
                </div>
                <div>
                  <span className="font-bold text-[#10243F] block mb-0.5">Phone:</span>
                  <p>{selectedDealer.mobileNumber || selectedDealer.phone || 'N/A'}</p>
                </div>
                <div>
                  <span className="font-bold text-[#10243F] block mb-0.5">Email:</span>
                  <p>{selectedDealer.email || 'N/A'}</p>
                </div>
                <div>
                  <span className="font-bold text-[#10243F] block mb-0.5">Dealer Code:</span>
                  <p className="font-mono text-[11px] font-semibold text-[#20B8B0]">{selectedDealer.dealerCode || 'N/A'}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="font-bold text-[#10243F] block mb-1">Products Supplied:</span>
                <div className="flex flex-wrap gap-1.5">
                  {Array.isArray(selectedDealer.productsSupplied) && selectedDealer.productsSupplied.length > 0 ? (
                    selectedDealer.productsSupplied.map((p, i) => (
                      <span key={i} className="px-2 py-0.5 bg-white border border-[#20B8B0]/30 text-[#20B8B0] text-[10px] font-bold rounded-md">
                        {p}
                      </span>
                    ))
                  ) : (
                    <span className="px-2 py-0.5 bg-white border border-[#20B8B0]/30 text-[#20B8B0] text-[10px] font-bold rounded-md">
                      Catlin Pharmaceuticals Range
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <a
                href={`tel:${selectedDealer.mobileNumber || selectedDealer.phone || ''}`}
                className="flex-1 py-3 bg-[#20B8B0] hover:bg-[#159A73] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <span className="material-symbols-outlined text-base">call</span>
                <span>Call Dealer</span>
              </a>
              <button
                onClick={() => setSelectedDealer(null)}
                className="px-5 py-3 border border-gray-200 text-[#526780] font-bold text-xs rounded-xl hover:bg-gray-50"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* PARTNER WITH US INQUIRY MODAL */}
      {isPartnerModalOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl border border-[#E3F0F2] w-[92%] max-w-120 p-6 md:p-8 shadow-2xl space-y-5 relative my-auto animate-in fade-in zoom-in duration-200 shrink-0">
            <button
              onClick={() => setIsPartnerModalOpen(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-[#10243F] p-2 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>

            <div className="text-center space-y-1.5 pr-4">
              <h3 className="text-2xl font-extrabold text-[#10243F]">Become a Catlin Dealer</h3>
              <p className="text-xs text-[#526780]">Fill out the form below and our team will get in touch with you.</p>
            </div>

            {partnerSubmitted ? (
              <div className="bg-[#E8F8F1] border border-[#45C99A]/30 p-6 rounded-2xl text-center space-y-2">
                <span className="material-symbols-outlined text-4xl text-[#159A73]">check_circle</span>
                <h4 className="text-sm font-bold text-[#10243F]">Application Submitted!</h4>
                <p className="text-xs text-[#159A73]">Thank you for your interest. Our partnership manager will reach out within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handlePartnerSubmit} className="space-y-4 w-full">
                <div className="w-full">
                  <label className="block text-xs font-bold text-[#10243F] mb-1">Business / Agency Name</label>
                  <input required type="text" placeholder="e.g. Apex Medical Distributors" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-[#10243F] focus:outline-none focus:border-[#20B8B0] focus:bg-white transition-all" />
                </div>
                <div className="w-full">
                  <label className="block text-xs font-bold text-[#10243F] mb-1">Contact Person Name</label>
                  <input required type="text" placeholder="Your Full Name" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-[#10243F] focus:outline-none focus:border-[#20B8B0] focus:bg-white transition-all" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                  <div className="w-full">
                    <label className="block text-xs font-bold text-[#10243F] mb-1">Phone Number</label>
                    <input required type="tel" placeholder="+91 98765 43210" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-[#10243F] focus:outline-none focus:border-[#20B8B0] focus:bg-white transition-all" />
                  </div>
                  <div className="w-full">
                    <label className="block text-xs font-bold text-[#10243F] mb-1">City / State</label>
                    <input required type="text" placeholder="e.g. Jaipur, Rajasthan" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-[#10243F] focus:outline-none focus:border-[#20B8B0] focus:bg-white transition-all" />
                  </div>
                </div>
                <div className="w-full">
                  <label className="block text-xs font-bold text-[#10243F] mb-1">Email Address</label>
                  <input required type="email" placeholder="name@company.com" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-[#10243F] focus:outline-none focus:border-[#20B8B0] focus:bg-white transition-all" />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-linear-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] hover:opacity-95 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer mt-2"
                >
                  Submit Application
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
