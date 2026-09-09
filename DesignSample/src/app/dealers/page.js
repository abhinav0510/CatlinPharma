"use client";

import React, { useState } from 'react';
import Link from 'next/link';

// Sample Dealers Dataset
const initialDealers = [
  {
    id: 1,
    name: 'Sharma Pharma Distributors',
    category: 'Authorised Dealer',
    state: 'Delhi',
    city: 'New Delhi',
    address: 'B-14/2 Commercial Complex, Connaught Place, New Delhi - 110001',
    phone: '+91 98765 43210',
    email: 'info@sharmapharma.com',
    contactPerson: 'Rajesh Sharma',
    gstin: '07AAAAA0000A1Z5',
    license: 'DL-2023-DEL-89412',
    region: 'North',
    rating: 4.9,
    productsSupplied: ['Tablets', 'Capsules', 'Injectables', 'Syrups'],
    mapCoords: { top: '32%', left: '42%' }
  },
  {
    id: 2,
    name: 'Metro Medical Agency',
    category: 'Authorised Dealer',
    state: 'Maharashtra',
    city: 'Mumbai',
    address: '402 Trade Centre, BKC, Bandra East, Mumbai, Maharashtra - 400051',
    phone: '+91 98200 12345',
    email: 'sales@metromedical.in',
    contactPerson: 'Vikram Mehta',
    gstin: '27BBBBB1111B2Z4',
    license: 'MH-MZ2-2022-44102',
    region: 'West',
    rating: 4.8,
    productsSupplied: ['Tablets', 'Syrups', 'Capsules'],
    mapCoords: { top: '56%', left: '26%' }
  },
  {
    id: 3,
    name: 'Eastern Healthcare Supplies',
    category: 'Authorised Dealer',
    state: 'West Bengal',
    city: 'Kolkata',
    address: '88 Park Street, 3rd Floor, Salt Lake, Kolkata, West Bengal - 700016',
    phone: '+91 93300 56789',
    email: 'info@easternhealthcare.com',
    contactPerson: 'Anirban Das',
    gstin: '19CCCCC2222C3Z3',
    license: 'WB-KOL-2021-99201',
    region: 'East',
    rating: 4.7,
    productsSupplied: ['Tablets', 'Injectables'],
    mapCoords: { top: '48%', left: '74%' }
  },
  {
    id: 4,
    name: 'Sanjivani Medical Services',
    category: 'Authorised Dealer',
    state: 'Karnataka',
    city: 'Bangalore',
    address: '15/A Indiranagar 100ft Road, Bengaluru, Karnataka - 560038',
    phone: '+91 90080 11223',
    email: 'contact@sanjivanimed.com',
    contactPerson: 'Suresh Rao',
    gstin: '29DDDDD3333D4Z2',
    license: 'KA-BNG-2023-11029',
    region: 'South',
    rating: 4.9,
    productsSupplied: ['Tablets', 'Capsules', 'Injectables', 'Syrups'],
    mapCoords: { top: '74%', left: '44%' }
  },
  {
    id: 5,
    name: 'Gupta Pharma Distributors',
    category: 'Authorised Dealer',
    state: 'Uttar Pradesh',
    city: 'Lucknow',
    address: '12 Hazratganj Main Road, Lucknow, Uttar Pradesh - 226001',
    phone: '+91 99190 33445',
    email: 'guptapharma@outlook.com',
    contactPerson: 'Alok Gupta',
    gstin: '09EEEEE4444E5Z1',
    license: 'UP-LKO-2022-77182',
    region: 'North',
    rating: 4.8,
    productsSupplied: ['Tablets', 'Syrups'],
    mapCoords: { top: '36%', left: '52%' }
  },
  {
    id: 6,
    name: 'Sai Healthcare Agency',
    category: 'Authorised Dealer',
    state: 'Telangana',
    city: 'Hyderabad',
    address: 'Plot 45, HITEC City Phase 2, Madhapur, Hyderabad - 500081',
    phone: '+91 97010 55678',
    email: 'sales@saihealthcare.in',
    contactPerson: 'K. V. Reddy',
    gstin: '36FFFFF5555F6Z0',
    license: 'TG-HYD-2023-30941',
    region: 'South',
    rating: 4.9,
    productsSupplied: ['Tablets', 'Capsules', 'Injectables'],
    mapCoords: { top: '63%', left: '48%' }
  },
  {
    id: 7,
    name: 'Jain Medical Corporation',
    category: 'Authorised Dealer',
    state: 'Gujarat',
    city: 'Ahmedabad',
    address: '204 CG Road, Navrangpura, Ahmedabad, Gujarat - 380009',
    phone: '+91 92270 88990',
    email: 'info@jainmedicalcorp.com',
    contactPerson: 'Pradeep Jain',
    gstin: '24GGGGG6666G7Z9',
    license: 'GJ-AMD-2022-88120',
    region: 'West',
    rating: 4.7,
    productsSupplied: ['Tablets', 'Capsules', 'Syrups'],
    mapCoords: { top: '48%', left: '22%' }
  },
  {
    id: 8,
    name: 'Bharat Pharma Distributors',
    category: 'Authorised Dealer',
    state: 'Tamil Nadu',
    city: 'Chennai',
    address: '77 Mount Road, Guindy, Chennai, Tamil Nadu - 600032',
    phone: '+91 90870 44556',
    email: 'bharatpharma@info.com',
    contactPerson: 'M. Subramanian',
    gstin: '33HHHHH7777H8Z8',
    license: 'TN-CHN-2023-55610',
    region: 'South',
    rating: 4.8,
    productsSupplied: ['Tablets', 'Injectables', 'Syrups'],
    mapCoords: { top: '78%', left: '50%' }
  }
];

export default function DealerNetworkPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedState, setSelectedState] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [selectedDealer, setSelectedDealer] = useState(null);
  const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
  const [partnerSubmitted, setPartnerSubmitted] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // States & Cities options derived from dataset
  const statesList = ['All', ...new Set(initialDealers.map(d => d.state))];
  const citiesList = selectedState === 'All'
    ? ['All', ...new Set(initialDealers.map(d => d.city))]
    : ['All', ...new Set(initialDealers.filter(d => d.state === selectedState).map(d => d.city))];

  // Filter Dealers
  const filteredDealers = initialDealers.filter(dealer => {
    const matchesSearch =
      dealer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      dealer.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      dealer.state.toLowerCase().includes(searchTerm.toLowerCase()) ||
      dealer.address.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesState = selectedState === 'All' || dealer.state === selectedState;
    const matchesCity = selectedCity === 'All' || dealer.city === selectedCity;

    return matchesSearch && matchesState && matchesCity;
  });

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
      
      {/* Mobile Drawer Backdrop */}
      <div
        className={`fixed inset-0 z-[60] bg-black/35 backdrop-blur-xs transition-opacity duration-500 ${isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsMenuOpen(false)}
      />

      {/* Mobile Navigation Drawer */}
      <div className={`fixed top-0 left-0 z-[61] w-[85%] max-w-[360px] h-full bg-white shadow-2xl transition-transform duration-500 ease-out flex flex-col overflow-y-auto ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col p-6 space-y-4 h-full relative">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <img src="/assets/catlin_logo.png" alt="Catlin Logo" className="h-9 w-auto object-contain" />
              <h2 className="text-xl font-extrabold text-[#10243F]">Catlin Pharma</h2>
            </div>
            <button onClick={() => setIsMenuOpen(false)} className="p-2 text-[#64748B] hover:bg-gray-100 rounded-full">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <nav className="flex flex-col space-y-2">
            <Link href="/" className="text-[#10243F] p-4 flex items-center gap-4 hover:bg-[#EEF8FA] rounded-xl hover:text-[#20B8B0] font-semibold" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-[#20B8B0]">home</span>
              <span>Home</span>
            </Link>
            <Link href="/about" className="text-[#10243F] p-4 flex items-center gap-4 hover:bg-[#EEF8FA] rounded-xl hover:text-[#20B8B0] font-semibold" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-[#20B8B0]">info</span>
              <span>About Us</span>
            </Link>
            <Link href="/#products" className="text-[#10243F] p-4 flex items-center gap-4 hover:bg-[#EEF8FA] rounded-xl hover:text-[#20B8B0] font-semibold" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-[#20B8B0]">medication</span>
              <span>Products</span>
            </Link>
            <Link href="/dealers" className="bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] text-white p-4 flex items-center gap-4 rounded-xl font-bold" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined">storefront</span>
              <span>Dealer Network</span>
            </Link>
          </nav>
        </div>
      </div>

      {/* Floating Header Navbar */}
      <header className="sticky top-6 z-50 flex justify-center px-6 md:px-12 mb-8">
        <div className="w-full max-w-[1440px] flex justify-between items-center bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(16,36,63,0.06)] border border-white/80 rounded-full py-2.5 px-6 md:px-8">
          
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 select-none group">
            <img src="/assets/catlin_logo.png" alt="Catlin Logo" className="h-9 md:h-10 w-auto object-contain group-hover:scale-105 transition-transform" />
            <div className="flex flex-col leading-none">
              <span className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#10243F]">
                Catlin
              </span>
              <span className="text-[9px] md:text-[10px] tracking-[0.22em] font-bold uppercase text-[#20B8B0] mt-0.5">
                PHARMACEUTICALS
              </span>
            </div>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-1.5 bg-white/90 backdrop-blur-md shadow-xs border border-slate-100/80 px-3 py-1.5 rounded-full">
            <Link href="/" className="text-sm font-semibold px-4 py-2 rounded-full text-[#10243F] hover:text-[#20B8B0] hover:bg-[#EEF8FA] transition-all">
              Home
            </Link>
            <Link href="/about" className="text-sm font-semibold px-4 py-2 rounded-full text-[#10243F] hover:text-[#20B8B0] hover:bg-[#EEF8FA] transition-all">
              About
            </Link>
            <Link href="/#products" className="text-sm font-semibold px-4 py-2 rounded-full text-[#10243F] hover:text-[#20B8B0] hover:bg-[#EEF8FA] transition-all">
              Products
            </Link>
            <Link href="/#rd" className="text-sm font-semibold px-4 py-2 rounded-full text-[#10243F] hover:text-[#20B8B0] hover:bg-[#EEF8FA] transition-all">
              R&D
            </Link>
            <Link href="/dealers" className="text-sm font-bold px-6 py-2 rounded-full bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] text-white shadow-sm shadow-teal-500/20 transition-all">
              Dealers
            </Link>
            <Link href="/#contact" className="text-sm font-semibold px-4 py-2 rounded-full text-[#10243F] hover:text-[#20B8B0] hover:bg-[#EEF8FA] transition-all">
              Contact
            </Link>
          </nav>

          {/* Action Icons */}
          <div className="flex items-center gap-3">
            <Link
              href="/#contact"
              className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-white shadow-[0_8px_25px_rgba(16,36,63,0.08)] border border-white/80 text-[#20B8B0] hover:text-[#238EDB] hover:scale-105 transition-all flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-2xl font-bold">mail</span>
            </Link>

            <button
              onClick={() => setIsMenuOpen(true)}
              className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-white shadow-[0_8px_25px_rgba(16,36,63,0.08)] border border-white/80 text-[#10243F] hover:text-[#20B8B0] flex items-center justify-center md:hidden"
            >
              <span className="material-symbols-outlined text-xl font-bold">menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Page Container */}
      <main className="max-w-[1440px] mx-auto px-6 md:px-12 pt-4 pb-20 space-y-12">
        
        {/* HERO SECTION */}
        <section className="relative rounded-[2.5rem] bg-gradient-to-br from-[#F8FCFD] via-[#EEF8FA] via-[#E7F4FB] to-[#DFF5F0] p-8 md:p-14 overflow-hidden border border-[#20B8B0]/15 shadow-sm">
          
          {/* Subtle Ambient Radial Highlight */}
          <div className="absolute top-0 right-0 w-[55%] h-[80%] bg-[radial-gradient(ellipse_at_80%_30%,rgba(35,142,219,0.14)_0%,transparent_60%)] pointer-events-none z-0" />
          <div className="absolute bottom-0 right-0 w-[60%] h-[60%] bg-[radial-gradient(ellipse_at_85%_85%,rgba(69,201,154,0.18)_0%,transparent_60%)] pointer-events-none z-0" />

          {/* Molecular Network Lines Decorative Graphics */}
          <div className="absolute inset-0 pointer-events-none opacity-40 z-0">
            <svg className="w-full h-full" viewBox="0 0 1000 500" fill="none">
              <path d="M 100,100 L 250,180 L 400,120 L 550,220 L 700,140" stroke="#B9E3EC" strokeWidth="1.5" opacity="0.4" strokeDasharray="4 4" />
              <circle cx="250" cy="180" r="4" fill="#7DD9D4" opacity="0.6" />
              <circle cx="400" cy="120" r="5" fill="#8BC9EA" opacity="0.5" />
              <circle cx="550" cy="220" r="4" fill="#20B8B0" opacity="0.5" />
            </svg>
          </div>

          <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-center justify-between relative z-10 w-full">
            
            {/* Left Content */}
            <div className="w-full lg:w-1/2 space-y-6 min-w-0">
              
              {/* Breadcrumb */}
              <nav className="flex items-center gap-2 text-xs text-[#64748B] font-semibold">
                <Link href="/" className="hover:text-[#20B8B0]">Home</Link>
                <span>&gt;</span>
                <span className="text-[#20B8B0]">Dealers</span>
              </nav>

              {/* Title */}
              <h1 className="text-4xl md:text-6xl font-extrabold text-[#10243F] leading-[1.12] tracking-tight w-full">
                Our Trusted <br />
                <span className="bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] bg-clip-text text-transparent">
                  Dealer Network
                </span>
              </h1>

              {/* Decorative Line */}
              <div className="w-14 h-1 bg-[#20B8B0] rounded-full" />

              {/* Subtitle Description */}
              <p className="w-full text-base text-[#526780] leading-relaxed max-w-xl">
                Our dealers play a vital role in ensuring the availability and timely delivery of Catlin&apos;s high-quality pharmaceutical products across the country.
              </p>

            </div>

            {/* Right Map Graphic & Trusted Partners Card */}
            <div className="w-full lg:w-1/2 flex justify-center lg:justify-end relative min-w-0">
              <div className="relative w-full max-w-[480px] aspect-[4/3] bg-gradient-to-br from-[#E7F4FB]/80 to-[#DFF5F0]/80 rounded-3xl p-6 border border-white/80 shadow-md flex items-center justify-center">
                
                {/* SVG Vector Map of India */}
                <div className="relative w-full h-full flex items-center justify-center select-none">
                  <svg viewBox="0 0 400 420" className="w-full h-full drop-shadow-xs">
                    {/* Simplified India Map Silhouette Path */}
                    <path
                      d="M 180,40 C 200,45 220,60 220,75 C 230,85 250,90 260,110 C 270,130 290,140 280,165 C 265,180 270,200 250,220 C 230,240 220,260 210,290 C 200,320 185,340 170,360 C 160,340 145,310 140,290 C 130,260 110,240 90,220 C 75,200 60,180 70,160 C 85,140 110,140 120,120 C 130,100 150,80 160,60 Z"
                      fill="#D9EEF5"
                      stroke="#B9E3EC"
                      strokeWidth="2"
                    />
                    <path
                      d="M 160,60 C 175,70 195,85 205,105 C 215,125 225,145 235,165 C 240,185 220,205 200,225 C 185,245 175,275 165,305 Z"
                      fill="#C9F0E4"
                      opacity="0.6"
                    />
                  </svg>

                  {/* Interactive Glowing Location Pins */}
                  {initialDealers.map((d) => (
                    <div
                      key={d.id}
                      className="absolute group cursor-pointer"
                      style={{ top: d.mapCoords.top, left: d.mapCoords.left }}
                      onClick={() => setSelectedDealer(d)}
                    >
                      <div className="relative flex items-center justify-center">
                        <span className="animate-ping absolute inline-flex h-4 w-4 rounded-full bg-[#20B8B0] opacity-75" />
                        <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-r from-[#20B8B0] to-[#238EDB] border-2 border-white shadow-md group-hover:scale-125 transition-transform" />
                        
                        {/* Tooltip on Pin Hover */}
                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-[#10243F] text-white text-[10px] font-bold py-1 px-2.5 rounded-md whitespace-nowrap shadow-lg pointer-events-none">
                          {d.city} ({d.name.split(' ')[0]})
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Floating Trusted Partners Card */}
                <div className="absolute bottom-4 right-4 bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-lg border border-white flex items-center gap-3 max-w-[210px]">
                  <div className="w-10 h-10 rounded-xl bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">verified_user</span>
                  </div>
                  <div>
                    <h4 className="text-xs font-extrabold text-[#10243F]">Trusted Partners</h4>
                    <p className="text-[10px] text-[#526780] leading-snug mt-0.5">Powering healthcare together across India.</p>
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
                className="w-full py-3 bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] hover:opacity-95 text-white rounded-xl font-bold text-xs tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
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
                <span className="text-3xl font-extrabold bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] bg-clip-text text-transparent">
                  {filteredDealers.length > 0 ? '128' : '0'}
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
                  <span className="text-[11px] text-[#526780]">36 Dealers</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 px-4 py-2 bg-[#F8FCFD] border border-[#DCECEF] rounded-2xl">
                <div className="w-8 h-8 rounded-full bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-sm font-bold">sprout</span>
                </div>
                <div className="flex flex-col text-xs leading-tight">
                  <span className="font-bold text-[#10243F]">South</span>
                  <span className="text-[11px] text-[#526780]">32 Dealers</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 px-4 py-2 bg-[#F8FCFD] border border-[#DCECEF] rounded-2xl">
                <div className="w-8 h-8 rounded-full bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-sm font-bold">wb_sunny</span>
                </div>
                <div className="flex flex-col text-xs leading-tight">
                  <span className="font-bold text-[#10243F]">East</span>
                  <span className="text-[11px] text-[#526780]">28 Dealers</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 px-4 py-2 bg-[#F8FCFD] border border-[#DCECEF] rounded-2xl">
                <div className="w-8 h-8 rounded-full bg-[#EAF9F6] text-[#20B8B0] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-sm font-bold">public</span>
                </div>
                <div className="flex flex-col text-xs leading-tight">
                  <span className="font-bold text-[#10243F]">West</span>
                  <span className="text-[11px] text-[#526780]">32 Dealers</span>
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
          {filteredDealers.length > 0 ? (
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
                      {dealer.category}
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
                      <span>{dealer.phone}</span>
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
              <span className="material-symbols-outlined text-5xl text-[#20B8B0] mb-3">search_off</span>
              <h3 className="text-lg font-bold text-[#10243F]">No dealers found</h3>
              <p className="text-sm text-[#526780] mt-1">Try resetting your search query or state/city filter.</p>
              <button
                onClick={handleReset}
                className="mt-4 px-6 py-2.5 bg-[#20B8B0] text-white font-bold text-xs rounded-xl hover:bg-[#159A73] transition-colors"
              >
                Reset Search
              </button>
            </div>
          )}

          {/* Pagination */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100">
            <span className="text-xs text-[#64748B]">
              Showing 1 to {filteredDealers.length} of 128 dealers
            </span>

            <div className="flex items-center gap-1.5">
              <button className="w-9 h-9 rounded-xl border border-[#DCECEF] bg-white text-[#526780] hover:border-[#20B8B0] flex items-center justify-center text-xs font-semibold">
                &lt;
              </button>
              <button className="w-9 h-9 rounded-xl bg-gradient-to-r from-[#45C99A] to-[#20B8B0] text-white flex items-center justify-center text-xs font-bold shadow-xs">
                1
              </button>
              <button className="w-9 h-9 rounded-xl border border-[#DCECEF] bg-white text-[#526780] hover:border-[#20B8B0] flex items-center justify-center text-xs font-semibold">
                2
              </button>
              <button className="w-9 h-9 rounded-xl border border-[#DCECEF] bg-white text-[#526780] hover:border-[#20B8B0] flex items-center justify-center text-xs font-semibold">
                3
              </button>
              <span className="px-1 text-[#64748B]">...</span>
              <button className="w-9 h-9 rounded-xl border border-[#DCECEF] bg-white text-[#526780] hover:border-[#20B8B0] flex items-center justify-center text-xs font-semibold">
                16
              </button>
              <button className="w-9 h-9 rounded-xl border border-[#DCECEF] bg-white text-[#526780] hover:border-[#20B8B0] flex items-center justify-center text-xs font-semibold">
                &gt;
              </button>
            </div>
          </div>

        </section>

        {/* "BECOME A CATLIN DEALER" BANNER CTA */}
        <section className="relative rounded-[2.5rem] bg-gradient-to-r from-[#EAF9F5] via-[#EEF8FA] to-[#E7F4FB] p-8 md:p-12 border border-white shadow-md overflow-hidden">
          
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
              <div className="relative w-full max-w-[380px] aspect-[16/10] rounded-3xl overflow-hidden border-2 border-white shadow-lg">
                <img
                  src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?q=80&w=800&auto=format&fit=crop"
                  alt="Become a Catlin Dealer Partnership"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#10243F]/40 to-transparent" />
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
                  className="h-13 pl-7 pr-2 bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] hover:opacity-95 text-white rounded-full font-bold text-xs tracking-widest inline-flex items-center gap-5 shadow-lg shadow-teal-500/20 hover:shadow-xl hover:-translate-y-0.5 transition-all group cursor-pointer"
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl border border-[#E3F0F2] w-[92%] max-w-[520px] p-6 md:p-8 shadow-2xl space-y-6 relative my-auto animate-in fade-in zoom-in duration-200 shrink-0">
            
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
                  {selectedDealer.category}
                </span>
                <h3 className="text-xl font-extrabold text-[#10243F] mt-1">{selectedDealer.name}</h3>
                <p className="text-xs text-[#64748B]">{selectedDealer.city}, {selectedDealer.state}</p>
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
                  <p>{selectedDealer.contactPerson}</p>
                </div>
                <div>
                  <span className="font-bold text-[#10243F] block mb-0.5">Phone:</span>
                  <p>{selectedDealer.phone}</p>
                </div>
                <div>
                  <span className="font-bold text-[#10243F] block mb-0.5">Email:</span>
                  <p>{selectedDealer.email}</p>
                </div>
                <div>
                  <span className="font-bold text-[#10243F] block mb-0.5">GSTIN:</span>
                  <p>{selectedDealer.gstin}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="font-bold text-[#10243F] block mb-1">Products Supplied:</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDealer.productsSupplied.map((p, i) => (
                    <span key={i} className="px-2 py-0.5 bg-white border border-[#20B8B0]/30 text-[#20B8B0] text-[10px] font-bold rounded-md">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <a
                href={`tel:${selectedDealer.phone}`}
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl border border-[#E3F0F2] w-[92%] max-w-[480px] p-6 md:p-8 shadow-2xl space-y-5 relative my-auto animate-in fade-in zoom-in duration-200 shrink-0">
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
                  className="w-full py-3.5 bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] hover:opacity-95 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer mt-2"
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
