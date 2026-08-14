import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSettings } from '../hooks/useSettings';
import { fetchApi } from '../utils/api';
import '../index.css';

function Home() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showAppBar, setShowAppBar] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [categories, setCategories] = useState([]);
  const { settings } = useSettings();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    setSubmitMessage('');

    const formData = new FormData(e.target);
    const payload = {
      type: 'CONTACT',
      subject: formData.get('productName') ? `Product Inquiry: ${formData.get('productName')}` : 'General Inquiry',
      name: formData.get('name') || '',
      email: formData.get('email') || '',
      phone: formData.get('phone') || '',
      additionalInfo: formData.get('qty') ? `Quantity: ${formData.get('qty')}` : '',
      message: formData.get('message') || ''
    };

    try {
      const response = await fetchApi('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        setSubmitMessage('Your message has been sent successfully! We will get back to you soon.');
        e.target.reset();
      } else {
        setSubmitMessage('Failed to send message. Please try again.');
      }
    } catch (err) {
      setSubmitMessage('Network error. Please try again later.');
    } finally {
      setSubmitLoading(false);
      setTimeout(() => setSubmitMessage(''), 5000);
    }
  };

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const response = await fetchApi('/api/categories');
        if (response.ok) {
          setCategories(await response.json());
        }
      } catch (err) {
        console.error('Failed to load categories', err);
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      if (window.scrollY > 100) {
        if (window.scrollY > lastScrollY) {
          setShowAppBar(false); // Scroll down -> hide
        } else {
          setShowAppBar(true); // Scroll up -> show
        }
      } else {
        setShowAppBar(true);
      }
      lastScrollY = window.scrollY;
    };

    window.addEventListener('scroll', handleScroll);
    
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.15
    };

    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('opacity-100', 'translate-y-0');
                entry.target.classList.remove('opacity-0', 'translate-y-8');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    document.querySelectorAll('.animate-on-scroll').forEach((section) => {
        section.classList.add('opacity-0', 'translate-y-8', 'transition-all', 'duration-700', 'ease-out');
        observer.observe(section);
    });

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="bg-[#F8FBFB] min-h-screen font-body-md text-on-surface">
      {/* TopAppBar */}
      <header
        className={`fixed top-0 w-full z-50 bg-white shadow-[0_4px_20px_rgba(0,0,0,0.05)] transition-all duration-300 ease-in-out ${
          showAppBar ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        <div className="flex justify-between items-center px-4 py-3 md:px-8 max-w-[1440px] mx-auto relative">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open menu"
              className="p-2 text-primary hover:bg-primary/5 transition-colors duration-300 rounded-full md:hidden"
              onClick={() => setIsMenuOpen(true)}
            >
              <span className="material-symbols-outlined text-2xl">menu</span>
            </button>
            <div className="flex items-center gap-2">
              <img src="/src/assets/caatlin logo.png" alt="Catlin Logo" className="w-8 h-8 md:w-10 md:h-10 object-contain" />
              <span className="font-headline-md text-xl md:text-2xl font-bold tracking-tight text-primary">
                {settings.site_name || 'Catlin'}
              </span>
            </div>
          </div>
          
          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            <Link to="/" className="font-label-md text-primary font-bold border-b-2 border-primary pb-1">Home</Link>
            <a href="/about" className="font-label-md text-on-surface-variant hover:text-primary transition-colors pb-1">About</a>
            <a href="#products" className="font-label-md text-on-surface-variant hover:text-primary transition-colors pb-1">Products</a>
            <Link to="/careers" className="font-label-md text-on-surface-variant hover:text-primary transition-colors pb-1">Careers</Link>
          </nav>

          <a href={`https://wa.me/${settings.contact_phone ? settings.contact_phone.replace(/\D/g, '') : '918090754575'}`} target="_blank" rel="noopener noreferrer" className="px-5 py-2.5 bg-primary text-white rounded-full font-label-md hover:bg-[#096B4A] transition-colors shadow-sm hidden md:flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2001/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
              <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z"/>
            </svg>
            Contact Us
          </a>
        </div>
      </header>

      {/* NavigationDrawer Overlay */}
      <div 
        className={`fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm transition-opacity duration-500 ${isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsMenuOpen(false)}
      ></div>

      {/* NavigationDrawer Panel */}
      <div className={`fixed top-0 left-0 z-[61] w-[85%] md:w-[30%] max-w-[400px] h-full bg-white shadow-2xl transition-transform duration-500 ease-out flex flex-col overflow-y-auto ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col p-6 space-y-4 h-full relative">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-headline-lg text-2xl font-bold text-primary">Menu</h2>
            <button onClick={() => setIsMenuOpen(false)} className="p-2 text-on-surface-variant hover:bg-gray-100 rounded-full">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <nav className="flex flex-col space-y-2">
            <a className="text-on-surface p-4 flex items-center gap-4 hover:bg-primary/5 rounded-xl hover:text-primary transition-colors font-medium" href="#about" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-secondary">biotech</span>
              <span className="font-body-lg">Innovation</span>
            </a>
            <a className="text-on-surface p-4 flex items-center gap-4 hover:bg-primary/5 rounded-xl hover:text-primary transition-colors font-medium" href="#manufacturing" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-secondary">factory</span>
              <span className="font-body-lg">Manufacturing</span>
            </a>
            <a className="text-on-surface p-4 flex items-center gap-4 hover:bg-primary/5 rounded-xl hover:text-primary transition-colors font-medium" href="#quality" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-secondary">verified</span>
              <span className="font-body-lg">Quality</span>
            </a>
            <Link to="/careers" className="text-on-surface p-4 flex items-center gap-4 hover:bg-primary/5 rounded-xl hover:text-primary transition-colors font-medium" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-secondary">work</span>
              <span className="font-body-lg">Careers</span>
            </Link>
          </nav>
        </div>
      </div>

      <main className="w-full relative pt-24 pb-12">
        {/* HERO SECTION */}
        <section className="relative w-full overflow-hidden max-w-[1440px] mx-auto px-4 md:px-8 py-8 md:py-16">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#E2F5ED] rounded-full filter blur-[100px] opacity-70 -z-10 translate-x-1/3 -translate-y-1/4"></div>
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#E6F0F9] rounded-full filter blur-[80px] opacity-70 -z-10 -translate-x-1/4 translate-y-1/4"></div>
          
          <div className="flex flex-col md:flex-row items-center justify-between gap-12">
            <div className="w-full md:w-[55%] flex flex-col items-start animate-on-scroll">
              <h1 className="font-display-lg text-4xl md:text-6xl font-bold text-[#022A1E] leading-[1.1] mb-6">
                Your Health, <br/>
                <span className="text-primary">Our Priority.</span>
              </h1>
              <p className="text-lg md:text-xl text-on-surface-variant mb-8 max-w-lg">
                Genuine medicines, trusted care delivered from our world-class manufacturing units to you.
              </p>
              
              <div className="flex flex-wrap gap-4 mb-10">
                <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-gray-100 shadow-sm">
                  <span className="material-symbols-outlined text-primary text-xl">verified</span>
                  <span className="font-medium text-sm text-gray-700">ISO 9001 Certified</span>
                </div>
                <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-gray-100 shadow-sm">
                  <span className="material-symbols-outlined text-primary text-xl">local_shipping</span>
                  <span className="font-medium text-sm text-gray-700">Fast & Safe</span>
                </div>
                <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-gray-100 shadow-sm">
                  <span className="material-symbols-outlined text-primary text-xl">support_agent</span>
                  <span className="font-medium text-sm text-gray-700">Expert Support</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                <a href="#products" className="bg-primary hover:bg-[#096B4A] text-white px-8 py-4 rounded-full font-bold transition-all shadow-[0_8px_20px_rgba(11,132,92,0.3)] hover:shadow-[0_8px_25px_rgba(11,132,92,0.4)] hover:-translate-y-1 flex items-center justify-center gap-2">
                  Explore Products
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </a>
                <a href="#about" className="bg-white hover:bg-gray-50 text-primary border border-gray-200 px-8 py-4 rounded-full font-bold transition-all flex items-center justify-center gap-2">
                  Learn More
                </a>
              </div>

              <div className="mt-10 flex items-center gap-4">
                <div className="flex -space-x-3">
                  <img src="https://i.pravatar.cc/100?img=1" className="w-10 h-10 rounded-full border-2 border-white shadow-sm" alt="User" />
                  <img src="https://i.pravatar.cc/100?img=2" className="w-10 h-10 rounded-full border-2 border-white shadow-sm" alt="User" />
                  <img src="https://i.pravatar.cc/100?img=3" className="w-10 h-10 rounded-full border-2 border-white shadow-sm" alt="User" />
                </div>
                <div>
                  <div className="text-xs text-gray-500 font-medium">Trusted globally</div>
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-gray-800">4.8</span>
                    <div className="flex text-yellow-400 text-sm">
                      ★★★★★
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="w-full md:w-[45%] relative animate-on-scroll delay-100">
              <div className="relative w-full aspect-square max-w-[500px] mx-auto bg-gradient-to-tr from-[#D1F4E0] to-[#E6F0F9] rounded-full p-8 shadow-inner flex items-center justify-center">
                 <img
                  alt="Catlin Pharmaceuticals Logo"
                  className="w-2/3 h-2/3 object-contain drop-shadow-2xl hover:scale-105 transition-transform duration-700"
                  src="src\assets\caatlin logo.png"
                  onError={(e) => { e.target.src = 'https://placehold.co/400x400/0B845C/FFFFFF?text=Catlin' }}
                />  
                
                {/* Floating Elements */}
                <div className="absolute top-10 left-10 bg-white p-3 rounded-2xl shadow-xl flex items-center gap-3 animate-bounce" style={{animationDuration: '3s'}}>
                  <div className="w-10 h-10 bg-[#E2F5ED] rounded-full flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary">science</span>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">R&D</div>
                    <div className="font-bold text-sm">Innovation</div>
                  </div>
                </div>

                <div className="absolute bottom-10 right-0 bg-white p-3 rounded-2xl shadow-xl flex items-center gap-3 animate-bounce" style={{animationDuration: '4s', animationDelay: '1s'}}>
                  <div className="w-10 h-10 bg-[#E6F0F9] rounded-full flex items-center justify-center">
                    <span className="material-symbols-outlined text-secondary">factory</span>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Facilities</div>
                    <div className="font-bold text-sm">Modern</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1: ABOUT (Stats) styled as a Trust Bar */}
        <section id="about" className="max-w-[1440px] mx-auto px-4 md:px-8 -mt-6 relative z-10 animate-on-scroll">
          <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-gray-100 p-6 md:p-8 flex flex-col md:flex-row justify-between items-center gap-6 md:gap-4">
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="w-14 h-14 rounded-full bg-[#E2F5ED] text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-3xl">public</span>
              </div>
              <div>
                <h3 className="font-bold text-lg text-gray-800">10+ Countries</h3>
                <p className="text-sm text-gray-500">Global Reach</p>
              </div>
            </div>
            <div className="hidden md:block w-px h-12 bg-gray-200"></div>
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="w-14 h-14 rounded-full bg-[#E6F0F9] text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-3xl">workspace_premium</span>
              </div>
              <div>
                <h3 className="font-bold text-lg text-gray-800">15+ Years</h3>
                <p className="text-sm text-gray-500">Experience</p>
              </div>
            </div>
            <div className="hidden md:block w-px h-12 bg-gray-200"></div>
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="w-14 h-14 rounded-full bg-[#E2F5ED] text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-3xl">domain</span>
              </div>
              <div>
                <h3 className="font-bold text-lg text-gray-800">5+ Units</h3>
                <p className="text-sm text-gray-500">Manufacturing</p>
              </div>
            </div>
            <div className="hidden md:block w-px h-12 bg-gray-200"></div>
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="w-14 h-14 rounded-full bg-[#E6F0F9] text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-3xl">category</span>
              </div>
              <div>
                <h3 className="font-bold text-lg text-gray-800">50+ Products</h3>
                <p className="text-sm text-gray-500">Portfolio</p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 6: PRODUCT CATEGORIES (Shop by Category Style) */}
        <section id="products" className="max-w-[1440px] mx-auto px-4 md:px-8 mt-20 animate-on-scroll">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-gray-800">Our Products</h2>
              <p className="text-gray-500 mt-2">Explore our range of high-quality formulations</p>
            </div>
            <a href="#" className="hidden md:flex items-center gap-1 text-primary font-bold hover:text-[#096B4A]">
              View all <span className="material-symbols-outlined text-sm">chevron_right</span>
            </a>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {categories.length > 0 ? (
              categories.map((c, index) => (
                <Link key={c.id} to={`/${c.slug}`} className="bg-white border border-gray-100 rounded-2xl p-6 flex flex-col items-center justify-center text-center hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] hover:border-primary/20 transition-all group">
                  <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform ${index % 2 === 0 ? 'bg-[#E2F5ED]' : 'bg-[#E6F0F9]'}`}>
                    {c.icon ? (
                      <img src={c.icon} alt={c.name} className="w-10 h-10 object-contain" />
                    ) : (
                      <span className={`material-symbols-outlined text-[40px] ${index % 2 === 0 ? 'text-primary' : 'text-secondary'}`}>medication</span>
                    )}
                  </div>
                  <h4 className="font-bold text-gray-800">{c.name}</h4>
                </Link>
              ))
            ) : (
              <div className="col-span-full py-8 text-center text-gray-500">No categories found.</div>
            )}
          </div>
        </section>

        {/* Promotional Banner Style (Manufacturing & R&D) */}
        <section id="manufacturing" className="max-w-[1440px] mx-auto px-4 md:px-8 mt-20 animate-on-scroll">
           <div className="bg-[#022A1E] rounded-3xl overflow-hidden flex flex-col md:flex-row relative">
              {/* Background abstract shapes */}
              <div className="absolute top-0 right-0 w-full h-full overflow-hidden pointer-events-none">
                <svg className="absolute right-0 top-0 h-full w-auto text-primary opacity-20 transform translate-x-1/3" viewBox="0 0 200 200" xmlns="http://www.w3.org/2001/svg">
                  <path fill="currentColor" d="M44.7,-76.4C58.8,-69.2,71.8,-59.1,81.6,-46.3C91.4,-33.5,98,-18.1,97.7,-2.8C97.4,12.5,90.2,27.6,80.7,40.8C71.2,54,59.4,65.3,45.8,73.5C32.2,81.7,16.1,86.8,0.3,86.3C-15.5,85.8,-31.1,79.7,-44.7,71.1C-58.3,62.5,-70,51.4,-77.8,38C-85.6,24.6,-89.5,8.9,-87.3,-6.1C-85.1,-21.1,-76.8,-35.4,-65.7,-46.2C-54.6,-57,-40.7,-64.3,-27.1,-71.4C-13.5,-78.5,-0.2,-85.4,13.7,-84.9C27.6,-84.4,41.4,-76.5,44.7,-76.4Z" transform="translate(100 100)" />
                </svg>
              </div>

              <div className="p-8 md:p-12 md:w-1/2 flex flex-col justify-center relative z-10 text-white">
                <div className="inline-block px-3 py-1 bg-white/10 text-[#D1F4E0] rounded-full text-xs font-bold uppercase tracking-wider mb-4 border border-white/20 w-max">
                  Infrastructure
                </div>
                <h2 className="text-3xl md:text-4xl font-bold mb-4 leading-tight">
                  Modern Facilities & Research Driven
                </h2>
                <p className="text-white/80 mb-8 max-w-md">
                  Backed by world-class manufacturing facilities and advanced technology, we deliver high-quality, affordable medicines while maintaining stringent regulatory standards.
                </p>
                <a href="#about" className="bg-white text-[#022A1E] px-6 py-3 rounded-full font-bold hover:bg-gray-100 transition-colors w-max flex items-center gap-2">
                  Learn More <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </a>
              </div>
              
              <div className="h-64 md:h-auto md:w-1/2 relative">
                <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-l from-transparent to-[#022A1E] z-10"></div>
                <img 
                  src="https://images.unsplash.com/photo-1587854692152-cbe660dbde88?q=80&w=2069&auto=format&fit=crop" 
                  alt="Modern Pharmacy Laboratory" 
                  className="w-full h-full object-cover"
                />
              </div>
           </div>
        </section>

        {/* SECTION 3: QUALITY (Process) */}
        <section id="quality" className="max-w-[1440px] mx-auto px-4 md:px-8 mt-20 animate-on-scroll">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800">Uncompromising Quality</h2>
            <p className="text-gray-500 mt-2 max-w-2xl mx-auto">
              Every step of our process is meticulously designed to ensure the highest standards of safety and efficacy.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[
              { num: 1, title: 'Research', icon: 'science', desc: 'Identifying targets and screening.' },
              { num: 2, title: 'Development', icon: 'biotech', desc: 'Formulation optimization.' },
              { num: 3, title: 'Manufacturing', icon: 'precision_manufacturing', desc: 'cGMP compliant production.' },
              { num: 4, title: 'Testing', icon: 'verified', desc: 'Stringent QA/QC protocols.' },
              { num: 5, title: 'Distribution', icon: 'local_shipping', desc: 'Global logistics network.' }
            ].map((step, idx) => (
              <div key={idx} className="bg-white border border-gray-100 p-6 rounded-2xl relative overflow-hidden group hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] hover:border-primary/20 transition-all">
                <div className="absolute -top-4 -right-4 text-[100px] font-black text-gray-50 group-hover:text-primary/5 transition-colors leading-none z-0">
                  {step.num}
                </div>
                <div className="relative z-10">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${idx % 2 === 0 ? 'bg-[#E2F5ED] text-primary' : 'bg-[#E6F0F9] text-secondary'}`}>
                    <span className="material-symbols-outlined">{step.icon}</span>
                  </div>
                  <h4 className="font-bold text-gray-800 mb-2">{step.title}</h4>
                  <p className="text-sm text-gray-500">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 11: CONTACT (Styled like bottom feature banners) */}
        <section className="max-w-[1440px] mx-auto px-4 md:px-8 mt-20 animate-on-scroll">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#E6F0F9] rounded-3xl p-8 flex flex-col md:flex-row items-center gap-6 relative overflow-hidden">
               <div className="z-10 flex-1">
                 <h3 className="text-2xl font-bold text-[#032B4F] mb-2">Connect with Us</h3>
                 <p className="text-[#032B4F]/80 mb-6 text-sm">
                   Get expert advice or inquire about our products.
                 </p>
                 <div className="space-y-3 mb-6">
                   <div className="flex items-center gap-3 text-[#032B4F]">
                     <span className="material-symbols-outlined">location_on</span>
                     <span className="text-sm font-medium">Mumbai, India 400060</span>
                   </div>
                   <div className="flex items-center gap-3 text-[#032B4F]">
                     <span className="material-symbols-outlined">mail</span>
                     <span className="text-sm font-medium">{settings.contact_email || 'info@catlinpharmaceuticals.com'}</span>
                   </div>
                 </div>
                 <a href={`mailto:${settings.contact_email || 'info@catlinpharmaceuticals.com'}`} className="bg-white text-secondary px-6 py-2.5 rounded-full font-bold text-sm hover:shadow-md transition-shadow inline-block">
                   Email Us
                 </a>
               </div>
               <div className="w-32 h-32 md:w-40 md:h-40 shrink-0 relative z-10">
                 <img src="https://illustrations.popsy.co/amber/customer-support.svg" alt="Support" className="w-full h-full object-contain" />
               </div>
            </div>

            <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgba(0,0,0,0.04)] rounded-3xl p-8 relative">
              <h3 className="text-xl font-bold text-gray-800 mb-6">Send an Inquiry</h3>
              {submitMessage && (
                <div className={`p-3 rounded-lg mb-4 text-sm ${submitMessage.includes('successfully') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                  {submitMessage}
                </div>
              )}
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <input className="w-full bg-[#F9FAFB] border border-gray-200 rounded-xl p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors" name="name" placeholder="Name" type="text" required />
                  </div>
                  <div>
                    <input className="w-full bg-[#F9FAFB] border border-gray-200 rounded-xl p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors" name="email" placeholder="Email" type="email" required />
                  </div>
                </div>
                <div>
                  <input className="w-full bg-[#F9FAFB] border border-gray-200 rounded-xl p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors" name="productName" placeholder="Product Name (Optional)" type="text" />
                </div>
                <div>
                  <textarea className="w-full bg-[#F9FAFB] border border-gray-200 rounded-xl p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors" name="message" placeholder="Your message..." rows="3" required></textarea>
                </div>
                <button 
                  className="w-full py-3 bg-primary text-white rounded-xl font-bold text-sm hover:bg-[#096B4A] transition-colors disabled:opacity-50" 
                  type="submit"
                  disabled={submitLoading}
                >
                  {submitLoading ? 'Sending...' : 'Submit Inquiry'}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="w-full pt-16 pb-8 px-4 md:px-8 bg-white border-t border-gray-100">
        <div className="max-w-[1440px] mx-auto">
          {/* Footer Stats similar to MediNova */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-12 border-b border-gray-100">
            <div className="flex flex-col items-center text-center">
              <span className="material-symbols-outlined text-primary text-3xl mb-2">groups</span>
              <h4 className="font-bold text-xl text-gray-800">1M+</h4>
              <p className="text-sm text-gray-500">Happy Customers</p>
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="material-symbols-outlined text-primary text-3xl mb-2">star</span>
              <h4 className="font-bold text-xl text-gray-800">4.8 <span className="text-yellow-400 text-sm">★</span></h4>
              <p className="text-sm text-gray-500">Average Rating</p>
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="material-symbols-outlined text-primary text-3xl mb-2">verified_user</span>
              <h4 className="font-bold text-xl text-gray-800">100%</h4>
              <p className="text-sm text-gray-500">Genuine Products</p>
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="material-symbols-outlined text-primary text-3xl mb-2">support_agent</span>
              <h4 className="font-bold text-xl text-gray-800">24/7</h4>
              <p className="text-sm text-gray-500">Customer Support</p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-center mt-8 gap-4">
            <div className="flex items-center gap-2">
              <img src="/src/assets/caatlin logo.png" alt="Catlin Logo" className="w-8 h-8 object-contain" />
              <span className="font-bold text-gray-800 text-lg">{settings.site_name || 'Catlin Pharmaceuticals'}</span>
            </div>
            <p className="text-sm text-gray-500 text-center md:text-left">
              © {new Date().getFullYear()} {settings.site_name || 'Catlin Pharmaceuticals'}. All rights reserved.
            </p>
            <div className="flex gap-4">
              <a href="#" className="text-sm text-gray-500 hover:text-primary">Privacy</a>
              <a href="#" className="text-sm text-gray-500 hover:text-primary">Terms</a>
              <a href="#" className="text-sm text-gray-500 hover:text-primary">Ethical Standards</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
