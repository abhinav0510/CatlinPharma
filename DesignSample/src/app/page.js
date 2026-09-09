"use client";

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useSettings } from '../hooks/useSettings';
import { fetchApi } from '../utils/api';


const MolecularCanvas = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let width = canvas.width = canvas.offsetWidth;
    let height = canvas.height = canvas.offsetHeight;

    const particles = [];
    const particleCount = 45;
    const connectionDistance = 130;

    class Particle {
      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.4;
        this.vy = (Math.random() - 0.5) * 0.4;
        this.radius = Math.random() * 3 + 2;
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > width) this.vx *= -1;
        if (this.y < 0 || this.y > height) this.vy *= -1;
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'; 
        ctx.fill();
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener('resize', handleResize);

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach(p => {
        p.update();
        p.draw();
      });

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < connectionDistance) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(185, 227, 236, ${0.4 * (1 - dist / connectionDistance)})`; // #B9E3EC at 10-20% opacity
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-0 opacity-80" />;
};

// Glass Bubble Component for redone hero section
const GlassBubble = ({ size, top, left, delay, duration, scale, color = 'mint' }) => {
  const gradientMap = {
    mint: 'radial-gradient(circle at 35% 35%, rgba(255, 255, 255, 0.95) 0%, rgba(223, 245, 240, 0.7) 40%, rgba(69, 201, 154, 0.35) 75%, rgba(32, 184, 176, 0.45) 100%)',
    teal: 'radial-gradient(circle at 35% 35%, rgba(255, 255, 255, 0.95) 0%, rgba(231, 244, 251, 0.7) 40%, rgba(32, 184, 176, 0.35) 75%, rgba(35, 142, 219, 0.45) 100%)',
    blue: 'radial-gradient(circle at 35% 35%, rgba(255, 255, 255, 0.95) 0%, rgba(231, 244, 251, 0.7) 40%, rgba(35, 142, 219, 0.3) 75%, rgba(35, 142, 219, 0.45) 100%)',
  };

  return (
    <div
      className="absolute rounded-full pointer-events-none animate-float"
      style={{
        width: size,
        height: size,
        top: top,
        left: left,
        animationDelay: delay,
        animationDuration: duration,
        transform: `scale(${scale})`,
        background: gradientMap[color] || gradientMap.mint,
        border: '1px solid rgba(255, 255, 255, 0.8)',
        boxShadow: 'inset 0 0 14px rgba(255, 255, 255, 0.9), 0 8px 24px rgba(32, 184, 176, 0.12)',
        backdropFilter: 'blur(2px)',
        zIndex: 5,
      }}
    />
  );
};

// Media assets and SVGs for Product Categories Redesign
const categoryMedia = {
  tablets: {
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 stroke-[#1E40AF] fill-none stroke-[2]" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
      </svg>
    ),
    image: '/assets/tablets_crop.png?v=2',
    desc: 'High quality formulations designed for optimal bioavailability.',
  },
  capsules: {
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 stroke-[#1E40AF] fill-none stroke-[2]" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-45 12 12)" />
        <line x1="7.5" y1="16.5" x2="16.5" y2="7.5" />
      </svg>
    ),
    image: '/assets/capsules_crop.png?v=2',
    desc: 'High quality formulations designed for optimal bioavailability.',
  },
  injectables: {
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 stroke-[#1E40AF] fill-none stroke-[2]" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 2l4 4" />
        <path d="M17 5l2.5 2.5" />
        <path d="M6.5 15.5l6-6 2 2-6 6z" />
        <path d="M8 17l-3.5 3.5H3v-1.5L6.5 15" />
        <path d="M3 21l-2 2" />
        <path d="M13.5 8.5l3.5-3.5" />
      </svg>
    ),
    image: '/assets/injectables_crop.png?v=2',
    desc: 'High quality formulations designed for optimal bioavailability.',
  },
  syrups: {
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 stroke-[#1E40AF] fill-none stroke-[2]" strokeLinecap="round" strokeLinejoin="round">
        <rect x="10" y="2" width="4" height="2" rx="0.5" />
        <path d="M11 4h2v2h-2z" />
        <path d="M8 8v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2z" />
        <line x1="10" y1="12" x2="14" y2="12" />
        <line x1="10" y1="15" x2="14" y2="15" />
      </svg>
    ),
    image: '/assets/syrups_crop.png?v=2',
    desc: 'High quality formulations designed for optimal bioavailability.',
  }
};

// Esteemed Partners list
const partnerLogos = [
  {
    name: 'Apollo Hospitals',
    logo: (
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#00875A] flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-2xl font-bold">local_hospital</span>
        </div>
        <div className="flex flex-col leading-tight text-left">
          <span className="text-base font-extrabold text-[#00875A] tracking-tight">Apollo</span>
          <span className="text-[9px] font-bold text-[#0052CC] uppercase tracking-widest">HOSPITALS</span>
        </div>
      </div>
    )
  },
  {
    name: 'Max Healthcare',
    logo: (
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 bg-[#0B2545] rounded-lg flex items-center justify-center shrink-0 text-[#20B8B0]">
          <span className="material-symbols-outlined text-xl">health_and_safety</span>
        </div>
        <div className="flex flex-col leading-tight text-left">
          <span className="text-lg font-black text-[#0B2545] tracking-tight">MAX</span>
          <span className="text-[9px] font-semibold text-[#526780]">Healthcare</span>
        </div>
      </div>
    )
  },
  {
    name: 'Fortis Hospitals',
    logo: (
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#107C41] flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-2xl font-bold">diversity_1</span>
        </div>
        <div className="flex flex-col leading-tight text-left">
          <span className="text-base font-extrabold text-[#107C41] tracking-tight">Fortis</span>
          <span className="text-[9px] font-bold text-[#D83B01] uppercase tracking-widest">HOSPITALS</span>
        </div>
      </div>
    )
  },
  {
    name: 'Cipla',
    logo: (
      <div className="flex flex-col items-center justify-center leading-tight">
        <span className="text-2xl font-black text-[#0284C7] tracking-tight">Cipla</span>
        <span className="text-[10px] italic text-[#64748B] font-medium mt-0.5">Caring for life</span>
      </div>
    )
  },
  {
    name: 'SRL Diagnostics',
    logo: (
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-2xl text-[#2563EB]">biotech</span>
        <div className="flex flex-col leading-tight text-left">
          <span className="text-lg font-black text-[#1E3A8A] tracking-tight">SRL</span>
          <span className="text-[9px] font-bold text-[#2563EB] tracking-wider">Diagnostics</span>
          <span className="text-[8px] text-emerald-600 font-medium">Trusted by millions</span>
        </div>
      </div>
    )
  },
  {
    name: 'AIIMS New Delhi',
    logo: (
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200 text-[#1E3A8A] flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-xl">medical_services</span>
        </div>
        <div className="flex flex-col leading-tight text-left">
          <span className="text-base font-black text-[#1E3A8A] tracking-tight">AIIMS</span>
          <span className="text-[9px] font-bold text-[#64748B]">New Delhi</span>
        </div>
      </div>
    )
  }
];

// Interactive 3D Parallax Card for About us section
const AboutInteractiveCard = () => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Tilt ranges from -8 to 8 degrees
    const tiltX = ((centerY - y) / centerY) * 8;
    const tiltY = ((x - centerX) / centerX) * 8;

    setTilt({ x: tiltX, y: tiltY });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  return (
    <div
      className="relative w-full max-w-[540px] aspect-[16/10.5] rounded-3xl overflow-hidden bg-linear-to-tr from-[#DBEAFE]/70 via-[#EFF6FF]/55 to-[#F8FAFC]/45 border border-blue-100/50 shadow-[0_20px_50px_rgba(59,113,243,0.08)] flex items-center justify-center transition-all duration-200 ease-out select-none"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        transformStyle: 'preserve-3d'
      }}
    >
      {/* Background DNA Helix */}
      <div
        className="absolute inset-0 w-full h-full pointer-events-none transition-transform duration-200 ease-out"
        style={{
          transform: `translate3d(${tilt.y * -0.3}px, ${tilt.x * 0.3}px, -20px) scale(1.02)`,
          transformStyle: 'preserve-3d'
        }}
      >
        <img
          src="/assets/about_dna_bg.png"
          alt="DNA Background"
          className="w-full h-full object-contain"
        />
      </div>

      {/* Floating Pill Layer */}
      <div
        className="absolute w-[31.25%] h-[58.33%] left-[25.39%] top-[41.67%] pointer-events-none transition-transform duration-200 ease-out"
        style={{
          transform: `translate3d(${tilt.y * 0.8}px, ${tilt.x * -0.8}px, 40px)`,
          transformStyle: 'preserve-3d'
        }}
      >
        <img
          src="/assets/about_pill.png"
          alt="Floating Pill"
          className="w-full h-full object-contain animate-about-pill"
        />
      </div>

      {/* Left Molecule Layer */}
      <div
        className="absolute w-[29.3%] h-[60.76%] left-[1.95%] top-[26.04%] pointer-events-none transition-transform duration-200 ease-out"
        style={{
          transform: `translate3d(${tilt.y * 0.5}px, ${tilt.x * -0.5}px, 20px)`,
          transformStyle: 'preserve-3d'
        }}
      >
        <img
          src="/assets/about_molecule_left.png"
          alt="Left Molecule"
          className="w-full h-full object-contain animate-about-mol-left"
        />
      </div>

      {/* Top Molecule Layer */}
      <div
        className="absolute w-[19.53%] h-[31.25%] left-[41.99%] top-[3.47%] pointer-events-none transition-transform duration-200 ease-out"
        style={{
          transform: `translate3d(${tilt.y * 0.3}px, ${tilt.x * -0.3}px, 15px)`,
          transformStyle: 'preserve-3d'
        }}
      >
        <img
          src="/assets/about_molecule_top.png"
          alt="Top Molecule"
          className="w-full h-full object-contain animate-about-mol-top"
        />
      </div>

      {/* Bottom Right Molecule Layer */}
      <div
        className="absolute w-[36.52%] h-[47.92%] left-[63.48%] top-[52.08%] pointer-events-none transition-transform duration-200 ease-out"
        style={{
          transform: `translate3d(${tilt.y * 0.6}px, ${tilt.x * -0.6}px, 30px)`,
          transformStyle: 'preserve-3d'
        }}
      >
        <img
          src="/assets/about_molecule_right.png"
          alt="Right Molecule"
          className="w-full h-full object-contain animate-about-mol-right"
        />
      </div>
    </div>
  );
};

function Home() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showAppBar, setShowAppBar] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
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
        const errorData = await response.json().catch(() => ({}));
        setSubmitMessage(errorData.error || 'Failed to send message. Please try again.');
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
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 80);
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();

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

  const scrollToContact = (e) => {
    e.preventDefault();
    const target = document.getElementById('contact');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-[#FAFBFD] min-h-screen font-body-md text-[#1E293B] p-4 md:p-6">
      {/* NavigationDrawer Panel */}
      <div
        className={`fixed inset-0 z-[60] bg-black/35 backdrop-blur-xs transition-opacity duration-500 ${isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsMenuOpen(false)}
      ></div>

      <div className={`fixed top-0 left-0 z-[61] w-[85%] max-w-[360px] h-full bg-white shadow-2xl transition-transform duration-500 ease-out flex flex-col overflow-y-auto ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col p-6 space-y-4 h-full relative">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <img src="/assets/catlin_logo.png" alt="Catlin Logo" className="h-9 w-auto object-contain drop-shadow-xs" />
              <h2 className="font-headline-lg text-xl font-bold text-[#1E40AF]">Catlin Pharma</h2>
            </div>
            <button onClick={() => setIsMenuOpen(false)} className="p-2 text-[#64748B] hover:bg-gray-100 rounded-full">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <nav className="flex flex-col space-y-2">
            <Link href="/" className="text-[#1E293B] p-4 flex items-center gap-4 hover:bg-primary/5 rounded-xl hover:text-primary transition-colors font-medium" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-secondary">home</span>
              <span className="font-body-lg">Home</span>
            </Link>
            <Link href="/about" className="text-[#1E293B] p-4 flex items-center gap-4 hover:bg-primary/5 rounded-xl hover:text-primary transition-colors font-medium" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-secondary">info</span>
              <span className="font-body-lg">About Us</span>
            </Link>
            <a className="text-[#1E293B] p-4 flex items-center gap-4 hover:bg-primary/5 rounded-xl hover:text-primary transition-colors font-medium" href="#products" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-secondary">medication</span>
              <span className="font-body-lg">Products</span>
            </a>
            <a className="text-[#1E293B] p-4 flex items-center gap-4 hover:bg-primary/5 rounded-xl hover:text-primary transition-colors font-medium" href="#rd" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-secondary">biotech</span>
              <span className="font-body-lg">R&D and Innovation</span>
            </a>
            <a className="text-[#1E293B] p-4 flex items-center gap-4 hover:bg-primary/5 rounded-xl hover:text-primary transition-colors font-medium" href="#manufacturing" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-secondary">factory</span>
              <span className="font-body-lg">Manufacturing</span>
            </a>
            <a href="#careers" className="text-[#1E293B] p-4 flex items-center gap-4 hover:bg-primary/5 rounded-xl hover:text-primary transition-colors font-medium" onClick={() => setIsMenuOpen(false)}>
              <span className="material-symbols-outlined text-secondary">work</span>
              <span className="font-body-lg">Careers</span>
            </a>
            <a className="text-[#1E293B] p-4 flex items-center gap-4 hover:bg-primary/5 rounded-xl hover:text-primary transition-colors font-medium" href="#contact" onClick={(e) => { setIsMenuOpen(false); scrollToContact(e); }}>
              <span className="material-symbols-outlined text-secondary">mail</span>
              <span className="font-body-lg">Contact Us</span>
            </a>
          </nav>
        </div>
      </div>

      {/* Fixed Sticky Header Navigation */}
      <header
        className={`fixed z-50 transition-all duration-500 ease-in-out flex justify-center ${
          isScrolled
            ? 'top-3 inset-x-4 md:inset-x-8'
            : 'top-6 md:top-8 inset-x-6 md:inset-x-12 bg-transparent'
        }`}
      >
        <div
          className={`w-full flex justify-between items-center transition-all duration-500 ease-in-out ${
            isScrolled
              ? 'max-w-7xl py-2.5 px-6 md:px-8 rounded-full shadow-lg backdrop-blur-xl bg-white/90 border border-white/80'
              : 'max-w-[1440px] py-0 px-0 bg-transparent shadow-none'
          }`}
        >
          {/* Left Catlin Logo */}
          <Link href="/" className="flex items-center gap-3 select-none group">
            <div className="relative flex items-center justify-center transition-all duration-300">
              <img
                src="/assets/catlin_logo.png"
                alt="Catlin Logo"
                className="h-9 md:h-10 w-auto object-contain group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#10243F] transition-colors duration-300" style={{ fontFamily: 'var(--font-manrope), sans-serif' }}>
                Catlin
              </span>
              <span className="text-[9px] md:text-[10px] tracking-[0.22em] font-bold uppercase text-[#20B8B0] transition-colors duration-300 mt-0.5">
                PHARMACEUTICALS
              </span>
            </div>
          </Link>

          {/* Center Navigation Capsule */}
          <nav className="hidden md:flex items-center gap-1.5 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(16,36,63,0.06)] border border-white/80 px-3 py-1.5 rounded-full">
            <Link href="/" className="text-sm font-bold px-6 py-2 rounded-full bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] text-white shadow-sm shadow-teal-500/20 transition-all">
              Home
            </Link>
            <a href="#about" className="text-sm font-semibold px-4 md:px-5 py-2 rounded-full text-[#10243F] hover:text-[#20B8B0] hover:bg-[#EEF8FA] transition-all">
              About
            </a>
            <a href="#products" className="text-sm font-semibold px-4 md:px-5 py-2 rounded-full text-[#10243F] hover:text-[#20B8B0] hover:bg-[#EEF8FA] transition-all">
              Products
            </a>
            <a href="#rd" className="text-sm font-semibold px-4 md:px-5 py-2 rounded-full text-[#10243F] hover:text-[#20B8B0] hover:bg-[#EEF8FA] transition-all">
              R&D
            </a>
            <a href="#careers" className="text-sm font-semibold px-4 md:px-5 py-2 rounded-full text-[#10243F] hover:text-[#20B8B0] hover:bg-[#EEF8FA] transition-all">
              Careers
            </a>
            <a href="#contact" onClick={(e) => scrollToContact(e)} className="text-sm font-semibold px-4 md:px-5 py-2 rounded-full text-[#10243F] hover:text-[#20B8B0] hover:bg-[#EEF8FA] transition-all">
              Contact
            </a>
          </nav>

          {/* Right Icon Actions */}
          <div className="flex items-center gap-3">
            <button
              aria-label="Messages"
              onClick={(e) => scrollToContact(e)}
              className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-white shadow-[0_8px_25px_rgba(16,36,63,0.08)] border border-white/80 text-[#20B8B0] hover:text-[#238EDB] hover:scale-105 transition-all flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-2xl font-bold">mail</span>
            </button>

            <button
              aria-label="Open menu"
              onClick={() => setIsMenuOpen(true)}
              className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-white shadow-[0_8px_25px_rgba(16,36,63,0.08)] border border-white/80 text-[#10243F] hover:text-[#20B8B0] transition-all flex items-center justify-center cursor-pointer md:hidden"
            >
              <span className="material-symbols-outlined text-xl font-bold">menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main card container */}
      <div className="relative w-full rounded-[2rem] md:rounded-[3rem] bg-gradient-to-br from-[#F8FCFD] via-[#EEF8FA] via-[#E7F4FB] to-[#DFF5F0] overflow-hidden shadow-xl border border-[#20B8B0]/20 mt-0">

        {/* Molecular particle network canvas */}
        <MolecularCanvas />

        {/* Ambient Radial Color Highlights */}
        <div className="absolute top-0 right-0 w-[55%] h-[70%] bg-[radial-gradient(ellipse_at_80%_30%,rgba(35,142,219,0.18)_0%,transparent_60%)] pointer-events-none z-0" />
        <div className="absolute bottom-0 right-0 w-[60%] h-[60%] bg-[radial-gradient(ellipse_at_85%_85%,rgba(69,201,154,0.22)_0%,transparent_60%)] pointer-events-none z-0" />
        
        {/* Subtle Background Waves */}
        <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden opacity-60">
          <svg viewBox="0 0 1440 900" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full object-cover">
            <path d="M-100 650 Q 300 400 700 600 T 1550 500" stroke="url(#wave1)" strokeWidth="2.5" fill="none" opacity="0.6" />
            <path d="M-50 720 Q 350 480 800 650 T 1600 580" stroke="url(#wave2)" strokeWidth="2" fill="none" opacity="0.4" />
            <path d="M 400 850 Q 850 450 1450 700" stroke="url(#wave1)" strokeWidth="3" fill="none" opacity="0.5" />
            <defs>
              <linearGradient id="wave1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#45C99A" stopOpacity="0.4" />
                <stop offset="50%" stopColor="#20B8B0" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#238EDB" stopOpacity="0.5" />
              </linearGradient>
              <linearGradient id="wave2" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#20B8B0" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#238EDB" stopOpacity="0.4" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Floating Glass Bubbles */}
        <GlassBubble size="85px" top="12%" left="53%" delay="0s" duration="7s" scale={1.0} color="teal" />
        <GlassBubble size="42px" top="20%" left="68%" delay="1.5s" duration="5.5s" scale={0.8} color="blue" />
        <GlassBubble size="55px" top="48%" left="57%" delay="0.8s" duration="8s" scale={0.9} color="mint" />
        <GlassBubble size="95px" top="68%" left="54%" delay="2s" duration="9s" scale={1.1} color="teal" />
        <GlassBubble size="48px" top="34%" left="92%" delay="2.5s" duration="6.5s" scale={0.85} color="mint" />
        <GlassBubble size="115px" top="78%" left="79%" delay="1s" duration="7.5s" scale={1.05} color="mint" />
        <GlassBubble size="65px" top="72%" left="48%" delay="3.2s" duration="8.5s" scale={0.95} color="blue" />

        {/* HERO CONTENT SECTION */}
        <section className="relative w-full min-h-[88vh] flex items-center justify-center overflow-hidden pt-36 pb-24 md:pt-40 md:pb-28 px-6 md:px-16 z-10">
          <div className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center relative z-10">
            
            {/* Left Column: Text & CTA */}
            <div className="lg:col-span-7 flex flex-col items-start animate-on-scroll">
              
              {/* Tag / Badge Pill */}
              <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-white/90 text-[#20B8B0] rounded-full text-xs font-bold uppercase tracking-wider border border-[#20B8B0]/25 backdrop-blur-md shadow-xs mb-8">
                <div className="w-5 h-5 rounded-full bg-[#E7F4FB] text-[#20B8B0] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-xs font-extrabold">verified</span>
                </div>
                <span className="tracking-widest">TRUSTED PROFESSIONALS</span>
              </div>

              {/* Title */}
              <h1
                className="text-5xl md:text-7xl font-extrabold text-[#10243F] leading-[1.08] tracking-tight mb-8 select-none"
                style={{ fontFamily: 'Inter, var(--font-manrope), sans-serif', letterSpacing: '-1.5px' }}
              >
                Advanced Care <br />
                <span className="bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] bg-clip-text text-transparent">
                  For Better Health
                </span>
              </h1>

              {/* Description */}
              <p className="text-base text-[#526780] leading-[1.75] mb-10 max-w-[576px] font-normal">
                Discover a healthcare experience uniquely tailored to your needs. Our dedicated team is here to provide you with personalized care, ensuring your well-being at every step.
              </p>

              {/* Action Button */}
              <div className="flex flex-col sm:flex-row gap-5 w-full sm:w-auto">
                <a
                  href="#products"
                  className="h-14 pl-8 pr-2 bg-gradient-to-r from-[#45C99A] via-[#20B8B0] to-[#238EDB] hover:opacity-95 text-white rounded-full font-bold text-xs tracking-widest flex items-center justify-between gap-6 transition-all shadow-lg shadow-teal-500/20 hover:shadow-xl hover:-translate-y-0.5 group"
                >
                  <span>GET STARTED</span>
                  <span className="w-10 h-10 rounded-full bg-white text-[#20B8B0] flex items-center justify-center shadow-xs group-hover:scale-105 transition-all">
                    <span className="material-symbols-outlined text-lg font-bold">arrow_forward</span>
                  </span>
                </a>
              </div>
            </div>

            {/* Right Column: Premium Product Centerpiece & Video thumbnail */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end animate-on-scroll relative">
              {/* Central Soft Ambient Glow behind bottle */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-88 h-88 bg-gradient-to-r from-[#45C99A]/20 via-[#20B8B0]/20 to-[#238EDB]/20 rounded-full blur-3xl pointer-events-none z-0" />

              <div className="relative w-full max-w-[430px] aspect-[4/5] flex items-center justify-center z-10">
                {/* Centerpiece Image */}
                <img
                  alt="Catlin NeoQ10 Supplement Bottle"
                  className="w-[88%] h-auto object-contain drop-shadow-[0_25px_50px_rgba(32,184,176,0.18)] hover:scale-103 transition-transform duration-1000 rotate-[3deg] select-none animate-float"
                  src="/assets/catlin_supplement_bottle.png"
                />

                {/* Floating Video Preview Card */}
                <div className="absolute right-[-15px] top-[18%] md:right-[-5px] bg-white/95 p-2.5 rounded-2xl shadow-xl shadow-slate-900/5 border border-white flex flex-col items-center gap-2 w-[145px] z-30 hover:scale-105 transition-all duration-300">
                  <div className="relative rounded-xl overflow-hidden aspect-video w-full bg-slate-100 flex items-center justify-center">
                    <img src="https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=200&auto=format&fit=crop" alt="Video preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/15 flex items-center justify-center">
                      <span className="w-7 h-7 rounded-full bg-[#20B8B0] text-white flex items-center justify-center shadow-md">
                        <span className="material-symbols-outlined text-xs font-bold">play_arrow</span>
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] font-extrabold text-[#10243F] uppercase tracking-widest text-center">FORMULA VIDEO</span>
                </div>
              </div>
            </div>

          </div>

          {/* Floating Vertical Social Pill */}
          <div className="absolute bottom-8 right-8 flex flex-col gap-4 bg-white/90 border border-white/80 backdrop-blur-md px-3 py-5 rounded-full shadow-lg shadow-teal-900/5 z-30">
            <a href="#" aria-label="Facebook" className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#20B8B0] hover:text-[#238EDB] hover:bg-teal-50 transition-all hover:scale-110 shadow-xs border border-gray-100">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
              </svg>
            </a>
            <a href="#" aria-label="Instagram" className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#20B8B0] hover:text-[#238EDB] hover:bg-teal-50 transition-all hover:scale-110 shadow-xs border border-gray-100">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
              </svg>
            </a>
            <a href="#" aria-label="LinkedIn" className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#20B8B0] hover:text-[#238EDB] hover:bg-teal-50 transition-all hover:scale-110 shadow-xs border border-gray-100">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
              </svg>
            </a>
          </div>

        </section>

      </div>

      <main className="w-full relative mt-12">

        {/* Floating Stats Bar Section */}
        <section className="bg-white py-12 px-6 md:px-16 border-b border-gray-100 rounded-3xl shadow-sm mb-16">
          <div className="max-w-7xl mx-auto animate-on-scroll">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <div>
                <h3 className="text-3xl md:text-4xl font-extrabold text-primary mb-1">25+</h3>
                <p className="text-xs md:text-sm text-[#64748B] font-medium uppercase tracking-wider">Years of Excellence</p>
              </div>
              <div className="border-l border-gray-100">
                <h3 className="text-3xl md:text-4xl font-extrabold text-primary mb-1">50+</h3>
                <p className="text-xs md:text-sm text-[#64748B] font-medium uppercase tracking-wider">Quality Products</p>
              </div>
              <div className="border-l border-gray-100">
                <h3 className="text-3xl md:text-4xl font-extrabold text-secondary mb-1">10+</h3>
                <p className="text-xs md:text-sm text-[#64748B] font-medium uppercase tracking-wider">Countries Worldwide</p>
              </div>
              <div className="border-l border-gray-100">
                <h3 className="text-3xl md:text-4xl font-extrabold text-secondary mb-1">100%</h3>
                <p className="text-xs md:text-sm text-[#64748B] font-medium uppercase tracking-wider">Quality Commitment</p>
              </div>
            </div>
          </div>
        </section>

        {/* REDESIGNED ABOUT SECTION */}
        <section id="about" className="max-w-7xl mx-auto px-6 md:px-12 py-20 animate-on-scroll">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#EFF6FF] text-[#2563EB] rounded-full text-xs font-bold uppercase tracking-wider">
                <span className="material-symbols-outlined text-base">groups</span>
                Who We Are
              </div>
              <h2 className="text-4xl md:text-5xl font-extrabold text-[#0F172A] leading-tight">
                About <span className="text-[#1E40AF] block mt-1">Catlin Pharma</span>
              </h2>
              <div className="w-12 h-1 bg-[#2563EB] rounded-full mt-4"></div>

              <p className="text-base text-[#475569] leading-relaxed mt-6">
                {(() => {
                  const raw = settings.about_company_details || "Catlin Pharmaceuticals is a trusted name in the pharmaceutical industry, committed to improving healthcare through innovation, quality, and affordable medicines.";
                  // Extract text content of the first <p> tag, or fall back to the full string stripped of tags
                  const match = raw.match(/<p[^>]*>([\/\s\S]*?)<\/p>/i);
                  const firstPara = match ? match[1].replace(/<[^>]+>/g, '') : raw.replace(/<[^>]+>/g, '');
                  return firstPara.trim();
                })()}
              </p>
              <div className="pt-2">
                <Link href="/about" className="bg-[#1E40AF] hover:bg-[#1E3A8A] text-white px-7 py-3.5 rounded-full font-bold transition-all inline-flex items-center gap-2 shadow-lg shadow-blue-600/10 hover:shadow-blue-600/25 hover:-translate-y-0.5 text-sm mt-4">
                  Know More About Us
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 relative flex justify-center">
              <AboutInteractiveCard />
            </div>

          </div>


        </section>

        {/* ESTEEMED PARTNERS CAROUSEL SECTION */}
        <section className="max-w-7xl mx-auto px-6 md:px-12 py-16 animate-on-scroll">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl md:text-4xl font-extrabold text-[#10243F] tracking-tight">
              Our Esteemed Partners
            </h2>
            <div className="w-12 h-1 bg-[#20B8B0] rounded-full mx-auto my-3" />
            <p className="text-sm md:text-base text-[#526780]">
              Partnering with trusted organizations to advance healthcare and wellbeing.
            </p>
          </div>

          {/* Partners Logos Carousel / Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6">
            {partnerLogos.map((partner, index) => (
              <div
                key={index}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:shadow-md hover:border-[#20B8B0]/40 transition-all duration-300 flex items-center justify-center min-h-[96px] group select-none hover:-translate-y-0.5"
              >
                {partner.logo}
              </div>
            ))}
          </div>
        </section>

        {/* FLOWCHART SECTION: OUR JOURNEY (From Research to Patient) */}
        <section className="bg-linear-to-b from-[#FAFBFD] to-[#FFFFFF] py-24 px-6 md:px-12 border-y border-[#E2E8F0] relative overflow-hidden">
          {/* Background DNA double helix on the left */}
          <img
            src="/assets/about_dna_bg.png"
            className="absolute left-[-7rem] top-4 w-[28rem] h-auto opacity-[0.32] pointer-events-none select-none z-0 animate-about-mol-left"
            alt="DNA Helix Decor"
          />
          {/* Background floating capsule pill on the right */}
          <img
            src="/assets/about_pill.png"
            className="absolute right-[-7rem] top-16 w-80 h-auto opacity-[0.30] rotate-[25deg] pointer-events-none select-none z-0 animate-about-pill"
            alt="Pill Decor"
          />

          {/* Subtle dotted mesh wave at the bottom */}
          <div className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none z-0 opacity-[0.35] select-none pointer-events-none">
            <svg className="relative block w-full h-[60px]" viewBox="0 0 1200 120" preserveAspectRatio="none">
              <path d="M0,0 C150,90 350,20 500,60 C650,100 850,30 1000,70 C1150,110 1200,90 1200,90 L1200,120 L0,120 Z" fill="url(#journey-dot-pattern)"></path>
              <defs>
                <pattern id="journey-dot-pattern" width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.5" fill="#3B82F6" opacity="0.2"></circle>
                </pattern>
              </defs>
            </svg>
          </div>

          <div className="max-w-7xl mx-auto animate-on-scroll relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-20">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#EFF6FF] text-[#2563EB] rounded-full text-xs font-bold uppercase tracking-wider mb-4">
                <span className="material-symbols-outlined text-base">track_changes</span>
                Our Journey
              </div>

              <h2 className="text-4xl md:text-5xl font-black text-[#0F172A] leading-tight">
                From Research to <span className="text-[#2563EB]">Patient</span>
              </h2>

              <p className="text-sm md:text-base text-[#64748B] mt-4 leading-relaxed max-w-2xl mx-auto">
                Meticulously processing every formulation with scientific accuracy <span className="md:block">to deliver safe, effective, and affordable medicines.</span>
              </p>
            </div>

            {/* Horizontal flow track */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6 relative z-10">
              {[
                { step: '01', title: 'Research & Dev', icon: '/assets/journey_step_1.png', desc: 'Synthesizing key raw targets and discovering better solutions.' },
                { step: '02', title: 'Formulation Dev', icon: '/assets/journey_step_2.png', desc: 'Developing optimal formulations for maximum efficacy.' },
                { step: '03', title: 'Manufacturing', icon: '/assets/journey_step_3.png', desc: 'Advanced manufacturing with precision and consistency.' },
                { step: '04', title: 'Quality Control', icon: '/assets/journey_step_4.png', desc: 'Rigorous testing at every stage to ensure safety and efficacy.' },
                { step: '05', title: 'Packaging', icon: '/assets/journey_step_5.png', desc: 'Compliant, secure, and tamper-proof packaging you can trust.' },
                { step: '06', title: 'Distribution', icon: '/assets/journey_step_6.png', desc: 'Reliable and safe delivery across the global healthcare chain.' }
              ].map((item, idx) => (
                <div key={idx} className="bg-white/80 backdrop-blur-xs border border-[#E2E8F0] p-6 pt-10 rounded-2xl flex flex-col items-center text-center relative group hover:shadow-xl hover:border-blue-100 transition-all duration-300">
                  {/* Step Floating Badge */}
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-[#1E40AF] text-white flex items-center justify-center text-[10px] font-extrabold shadow-md shadow-blue-900/10">
                    {item.step}
                  </div>

                  {/* 3D Cropped Step Icon */}
                  <div className="h-20 w-auto flex items-center justify-center mb-6">
                    <img
                      src={item.icon}
                      className="h-full w-auto object-contain transition-transform duration-300 group-hover:scale-108"
                      alt={item.title}
                    />
                  </div>

                  {/* Step tag */}
                  <span className="text-[10px] font-bold text-[#2563EB] uppercase tracking-wider mb-1.5">Step {item.step}</span>
                  <h4 className="font-extrabold text-sm text-[#0F172A] mb-2">{item.title}</h4>
                  <p className="text-[11px] text-[#64748B] leading-relaxed max-w-[140px] mx-auto">{item.desc}</p>

                  {/* Accent bottom line */}
                  <div className="w-6 h-0.5 bg-[#2563EB] rounded-full mt-4 opacity-0 group-hover:opacity-100 group-hover:w-10 transition-all duration-300"></div>

                  {/* Flow Arrow (only visible between steps on desktop) */}
                  {idx < 5 && (
                    <div className="hidden lg:flex absolute top-[35%] -right-4.5 -translate-y-1/2 z-20 items-center justify-center">
                      <div className="w-7 h-7 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#2563EB] shadow-sm">
                        <span className="material-symbols-outlined text-sm font-bold">chevron_right</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-center mt-14 relative z-10">
              <Link href="/about" className="bg-[#1E40AF] hover:bg-[#1E3A8A] text-white px-7 py-3 rounded-full font-bold transition-all inline-flex items-center gap-3 shadow-lg shadow-blue-600/10 hover:shadow-blue-600/25 hover:-translate-y-0.5 text-sm">
                Our Manufacturing
                <span className="w-6 h-6 rounded-full bg-white text-[#1E40AF] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-xs font-bold">arrow_forward</span>
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* REDESIGNED OUR PRODUCTS SECTION */}
        <section id="products" className="max-w-7xl mx-auto px-6 md:px-12 py-24 relative overflow-hidden animate-on-scroll">

          {/* Abstract Molecular Wireframe in the bottom-left corner */}
          <div className="absolute -bottom-12 -left-12 w-64 h-64 opacity-[0.22] pointer-events-none z-0 text-[#3B82F6] select-none">
            <svg viewBox="0 0 100 100" className="w-full h-full fill-none stroke-current stroke-[1.5]">
              <circle cx="20" cy="80" r="4" className="fill-current" />
              <circle cx="50" cy="60" r="3" className="fill-current" />
              <circle cx="80" cy="85" r="5" className="fill-current" />
              <circle cx="40" cy="30" r="4" className="fill-current" />
              <circle cx="75" cy="40" r="3" className="fill-current" />
              <circle cx="15" cy="25" r="5" className="fill-current" />
              <line x1="20" y1="80" x2="50" y2="60" />
              <line x1="50" y1="60" x2="80" y2="85" />
              <line x1="50" y1="60" x2="40" y2="30" />
              <line x1="40" y1="30" x2="75" y2="40" />
              <line x1="40" y1="30" x2="15" y2="25" />
              <line x1="75" y1="40" x2="80" y2="85" />
            </svg>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center relative z-10">

            {/* Left Column */}
            <div className="lg:col-span-5 flex flex-col justify-center space-y-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100/60 text-[#1E40AF] rounded-full text-xs font-bold uppercase tracking-wider w-fit">
                <span className="material-symbols-outlined text-sm font-bold">sell</span>
                Our Products
              </div>

              <div className="space-y-4">
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-[#0D304D] leading-tight select-none" style={{ fontFamily: 'var(--font-manrope), sans-serif' }}>
                  Quality Medicines, <br />Better Tomorrow
                </h2>
                <div className="w-12 h-1 bg-[#1E40AF] rounded-full"></div>
              </div>

              <p className="text-sm md:text-base text-[#475569] leading-relaxed">
                We develop and manufacture an extensive line of pharmaceutical formulations including tablets, capsules, injectables, and syrups across multiple therapeutic categories.
              </p>

              {/* Features Grid */}
              <div className="grid grid-cols-3 gap-4 pt-2">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-full border border-[#E0EAFF] bg-[#F1F5F9] text-[#1E40AF] flex items-center justify-center shadow-xs">
                    <span className="material-symbols-outlined text-lg">shield</span>
                  </div>
                  <h4 className="font-extrabold text-xs text-[#0D304D] tracking-wide">Premium Quality</h4>
                  <p className="text-[10px] text-[#64748B] leading-snug">Rigorous quality standards</p>
                </div>

                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-full border border-[#E0EAFF] bg-[#F1F5F9] text-[#1E40AF] flex items-center justify-center shadow-xs">
                    <span className="material-symbols-outlined text-lg">science</span>
                  </div>
                  <h4 className="font-extrabold text-xs text-[#0D304D] tracking-wide">Advanced Research</h4>
                  <p className="text-[10px] text-[#64748B] leading-snug">Driven by science and innovation</p>
                </div>

                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-full border border-[#E0EAFF] bg-[#F1F5F9] text-[#1E40AF] flex items-center justify-center shadow-xs">
                    <span className="material-symbols-outlined text-lg">public</span>
                  </div>
                  <h4 className="font-extrabold text-xs text-[#0D304D] tracking-wide">Global Reach</h4>
                  <p className="text-[10px] text-[#64748B] leading-snug">Trusted in 25+ countries</p>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-2">
                <a
                  href="#contact"
                  onClick={scrollToContact}
                  className="inline-flex items-center gap-6 h-12 pl-6 pr-1 bg-[#1E40AF] hover:bg-[#1E40AF]/95 text-white rounded-full font-bold text-xs tracking-wider transition-all shadow-md hover:shadow-lg group w-fit"
                >
                  <span>View All Products</span>
                  <span className="w-10 h-10 rounded-full bg-white text-[#1E40AF] flex items-center justify-center group-hover:translate-x-0.5 transition-transform shadow-xs">
                    <span className="material-symbols-outlined text-lg">arrow_forward</span>
                  </span>
                </a>
              </div>
            </div>

            {/* Right Column: Product Cards Grid */}
            <div className="lg:col-span-7">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8">
                {categories.length > 0 ? (
                  categories.map((c) => {
                    const cleanSlug = (c.slug && c.slug !== 'dcedc') ? c.slug : c.name?.toLowerCase().replace(/\s+/g, '-');
                    const media = categoryMedia[cleanSlug] || categoryMedia['tablets'];
                    return (
                      <Link
                        key={c.id}
                        href={`/${cleanSlug}`}
                        className="relative bg-white border border-[#E2E8F0] p-6 md:p-8 rounded-[2rem] shadow-[0_8px_30px_rgb(226,232,240,0.5)] hover:shadow-[0_20px_40px_rgb(148,163,184,0.15)] transition-all duration-300 group flex flex-col justify-between overflow-hidden min-h-[220px]"
                      >
                        {/* Decorative gradient background glow */}
                        <div className="absolute -bottom-16 -right-16 w-48 h-48 rounded-full bg-linear-to-br from-[#E0EAFF]/30 to-[#E0EAFF]/10 blur-xl pointer-events-none group-hover:scale-110 transition-transform duration-500 z-0"></div>

                        <div className="relative z-10 space-y-4">
                          {/* Circular Line-Art Icon */}
                          <div className="w-12 h-12 rounded-full border border-[#E0EAFF] bg-[#F8FAFC] text-[#1E40AF] flex items-center justify-center transition-transform group-hover:scale-105 duration-300 shadow-xs">
                            {media.icon}
                          </div>

                          {/* Title & Accent Dash */}
                          <div>
                            <h3 className="text-lg md:text-xl font-bold text-[#0D304D]">{c.name}</h3>
                            <div className="w-6 h-[2px] bg-[#1E40AF] mt-1.5"></div>
                          </div>

                          {/* Description */}
                          <p className="text-xs text-[#64748B] leading-relaxed max-w-xs">
                            {c.headline || media.desc}
                          </p>
                        </div>

                        {/* Footer section (Learn More and absolute image overlay) */}
                        <div className="relative z-10 flex justify-between items-end pt-6">
                          <span className="text-xs font-bold text-[#1E40AF] hover:text-[#0D2A6B] inline-flex items-center gap-1 transition-colors">
                            Learn More
                            <span className="material-symbols-outlined text-xs">arrow_forward</span>
                          </span>

                          {/* Crop Image Render */}
                          <div className="absolute right-0 -bottom-4 w-28 h-28 md:w-32 md:h-32 flex items-center justify-center transition-transform duration-500 group-hover:scale-105 select-none pointer-events-none">
                            <img src={media.image} alt={c.name} className="w-full h-full object-contain" />
                          </div>
                        </div>
                      </Link>
                    );
                  })
                ) : (
                  // Fallbacks in case api returned empty
                  Object.entries(categoryMedia).map(([slugKey, media], idx) => {
                    const titles = {
                      tablets: 'Tablets',
                      capsules: 'Capsules',
                      injectables: 'Injectables',
                      syrups: 'Syrups'
                    };
                    const name = titles[slugKey] || 'Tablets';
                    return (
                      <Link
                        key={idx}
                        href={`/${slugKey}`}
                        className="relative bg-white border border-[#E2E8F0] p-6 md:p-8 rounded-[2rem] shadow-[0_8px_30px_rgb(226,232,240,0.5)] hover:shadow-[0_20px_40px_rgb(148,163,184,0.15)] transition-all duration-300 group flex flex-col justify-between overflow-hidden min-h-[220px]"
                      >
                        {/* Decorative gradient background glow */}
                        <div className="absolute -bottom-16 -right-16 w-48 h-48 rounded-full bg-linear-to-br from-[#E0EAFF]/30 to-[#E0EAFF]/10 blur-xl pointer-events-none group-hover:scale-110 transition-transform duration-500 z-0"></div>

                        <div className="relative z-10 space-y-4">
                          {/* Circular Line-Art Icon */}
                          <div className="w-12 h-12 rounded-full border border-[#E0EAFF] bg-[#F8FAFC] text-[#1E40AF] flex items-center justify-center transition-transform group-hover:scale-105 duration-300 shadow-xs">
                            {media.icon}
                          </div>

                          {/* Title & Accent Dash */}
                          <div>
                            <h3 className="text-lg md:text-xl font-bold text-[#0D304D]">{name}</h3>
                            <div className="w-6 h-[2px] bg-[#1E40AF] mt-1.5"></div>
                          </div>

                          {/* Description */}
                          <p className="text-xs text-[#64748B] leading-relaxed max-w-[65%]">
                            {media.desc}
                          </p>
                        </div>

                        {/* Footer section (Learn More and absolute image overlay) */}
                        <div className="relative z-10 flex justify-between items-end pt-6">
                          <span className="text-xs font-bold text-[#1E40AF] hover:text-[#0D2A6B] inline-flex items-center gap-1 transition-colors">
                            Learn More
                            <span className="material-symbols-outlined text-xs">arrow_forward</span>
                          </span>

                          {/* Crop Image Render */}
                          <div className="absolute right-0 -bottom-4 w-28 h-28 md:w-32 md:h-32 flex items-center justify-center transition-transform duration-500 group-hover:scale-105 select-none pointer-events-none">
                            <img src={media.image} alt={name} className="w-full h-full object-contain" />
                          </div>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        </section>

        {/* REDESIGNED MANUFACTURING EXCELLENCE */}
        <section id="manufacturing" className="bg-[#F8FAFC] py-20 px-6 md:px-12 border-y border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto animate-on-scroll">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

              <div className="lg:col-span-5 space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#EFF6FF] text-[#2563EB] rounded-full text-xs font-bold uppercase tracking-wider">
                  <span className="material-symbols-outlined text-base">domain</span>
                  Manufacturing Excellence
                </div>

                <h2 className="text-4xl md:text-5xl font-extrabold text-[#0F172A] leading-tight">
                  World-Class <span className="text-[#1E40AF] block mt-1">Manufacturing</span> <span className="text-[#1E40AF] block">Facilities</span>
                </h2>

                <div className="w-12 h-1 bg-[#2563EB] rounded-full mt-4"></div>

                <p className="text-base text-[#475569] leading-relaxed mt-6">
                  Our state-of-the-art manufacturing units are built in compliance with advanced technological infrastructures and stringent global safety benchmarks to ensure reliable supply of life-saving drugs.
                </p>

                {/* Bullet checklist with circular icon badges */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-8">
                  {[
                    {
                      icon: 'verified',
                      title: 'WHO-GMP Certified',
                      desc: 'Certified facilities that meet international quality norms.'
                    },
                    {
                      icon: 'workspace_premium',
                      title: 'High Quality Standards',
                      desc: 'Robust processes ensuring consistent product excellence.'
                    },
                    {
                      icon: 'precision_manufacturing',
                      title: 'Advanced Technology',
                      desc: 'Cutting-edge equipment for precision and efficiency.'
                    },
                    {
                      icon: 'eco',
                      title: 'Environment Friendly',
                      desc: 'Sustainable practices for a greener tomorrow.'
                    }
                  ].map((bullet, idx) => (
                    <div key={idx} className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-blue-100/60 flex items-center justify-center text-[#1E40AF] shrink-0">
                        <span className="material-symbols-outlined text-xl">{bullet.icon}</span>
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="font-bold text-sm text-[#0F172A]">{bullet.title}</h4>
                        <p className="text-xs text-[#64748B] leading-relaxed">{bullet.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4">
                  <Link href="/about" className="bg-[#1E40AF] hover:bg-[#1E3A8A] text-white px-7 py-3 rounded-full font-bold transition-all inline-flex items-center gap-3 shadow-lg shadow-blue-600/10 hover:shadow-blue-600/25 hover:-translate-y-0.5 text-sm mt-4">
                    Explore Facilities
                    <span className="w-6 h-6 rounded-full bg-white text-[#1E40AF] flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-xs font-bold">arrow_forward</span>
                    </span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="relative w-full aspect-[16/11] rounded-3xl overflow-hidden shadow-xl border border-blue-100/50 flex flex-col md:flex-row justify-between items-stretch">
                  {/* Background Image of Scientist holding PCR plate */}
                  <img
                    src="/assets/manufacturing_lab.jpg"
                    alt="Manufacturing Lab"
                    className="absolute inset-0 w-full h-full object-cover z-0"
                  />
                  {/* Gradient overlay for text legibility */}
                  <div className="absolute inset-0 bg-linear-to-r from-blue-50/90 via-blue-50/30 to-transparent z-10 md:from-blue-50/80 md:via-blue-50/15 md:to-transparent"></div>

                  {/* Floating White Stat Cards on the left */}
                  <div className="relative z-20 w-full md:w-[48%] flex flex-col justify-center gap-3 p-4 md:p-6">
                    {[
                      { icon: 'domain', value: '10+', label: 'Manufacturing Units' },
                      { icon: 'groups', value: '1500+', label: 'Skilled Professionals' },
                      { icon: 'verified', value: '25+', label: 'Therapeutic Segments' },
                      { icon: 'public', value: '50+', label: 'Countries Served' }
                    ].map((stat, idx) => (
                      <div
                        key={idx}
                        className="bg-white/95 backdrop-blur-md p-3 md:p-4 rounded-2xl border border-blue-50/50 shadow-[0_8px_30px_rgba(59,113,243,0.06)] flex items-center gap-4 transition-all duration-300 hover:scale-[1.02]"
                      >
                        <div className="w-10 h-10 rounded-xl bg-blue-100/60 flex items-center justify-center text-[#1E40AF] shrink-0">
                          <span className="material-symbols-outlined text-xl">{stat.icon}</span>
                        </div>
                        <div>
                          <h4 className="font-extrabold text-[#0F172A] text-base md:text-lg leading-none">{stat.value}</h4>
                          <p className="text-[10px] md:text-xs text-[#64748B] font-semibold leading-tight mt-1">{stat.label}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Bottom overlay highlight bar */}
                  <div className="absolute bottom-0 right-0 left-0 md:left-[35%] bg-linear-to-r from-[#1E40AF]/95 to-[#2563EB]/95 backdrop-blur-md text-white py-3.5 px-6 md:px-8 flex items-center justify-between gap-4 z-20 rounded-tr-none rounded-br-none rounded-tl-3xl shadow-lg">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-lg opacity-90">verified</span>
                      <span className="text-[10px] md:text-xs font-bold tracking-wide uppercase">Quality Assured</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-lg opacity-90">science</span>
                      <span className="text-[10px] md:text-xs font-bold tracking-wide uppercase">Precision Driven</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-lg opacity-90">groups</span>
                      <span className="text-[10px] md:text-xs font-bold tracking-wide uppercase">People Focused</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* REDESIGNED R&D AND INNOVATION */}
        <section id="rd" className="max-w-7xl mx-auto px-6 md:px-12 py-20 animate-on-scroll">
          <div className="bg-linear-to-br from-[#EBF2FF] via-[#F3F7FF] to-[#FAFBFD] rounded-3xl p-8 md:p-12 relative overflow-hidden shadow-sm border border-white/50">
            {/* Background 3D ornaments and grid meshes */}
            {/* Top-Right DNA double helix */}
            <img
              src="/assets/about_dna_bg.png"
              className="absolute right-[-6rem] top-[-4rem] w-[22rem] h-auto opacity-[0.16] rotate-[45deg] pointer-events-none select-none z-0"
              alt="DNA decor"
            />
            {/* Top-Right Molecule */}
            <img
              src="/assets/about_molecule_right.png"
              className="absolute right-[12%] top-[-2rem] w-28 h-auto opacity-[0.20] pointer-events-none select-none z-0 animate-about-mol-top"
              alt="Molecule"
            />
            {/* Bottom-Right Molecule */}
            <img
              src="/assets/about_molecule_left.png"
              className="absolute right-[-4rem] bottom-[-4rem] w-52 h-auto opacity-[0.24] pointer-events-none select-none z-0 animate-about-mol-right"
              alt="Molecule decor"
            />
            {/* Bottom-Left DNA double helix */}
            <img
              src="/assets/about_dna_bg.png"
              className="absolute left-[-6rem] bottom-[-6rem] w-[22rem] h-auto opacity-[0.18] rotate-[-35deg] pointer-events-none select-none z-0"
              alt="DNA bottom decor"
            />
            {/* Bottom-Left Molecule */}
            <img
              src="/assets/about_molecule_top.png"
              className="absolute left-[28%] bottom-[-3rem] w-28 h-auto opacity-[0.18] pointer-events-none select-none z-0 animate-about-mol-left"
              alt="Molecule bottom"
            />

            {/* Dotted Grid at the bottom center */}
            <div className="absolute bottom-0 left-[30%] right-[30%] h-6 opacity-[0.25] pointer-events-none select-none z-0 overflow-hidden">
              <svg className="w-full h-full" viewBox="0 0 400 20" fill="none">
                <defs>
                  <pattern id="rd-dot-pattern" width="8" height="8" patternUnits="userSpaceOnUse">
                    <circle cx="1.5" cy="1.5" r="1.2" fill="#3B82F6" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#rd-dot-pattern)" />
              </svg>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center relative z-10">

              {/* Left Column */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] rounded-full text-xs font-bold uppercase tracking-wider w-fit">
                  <span className="material-symbols-outlined text-sm font-bold">science</span>
                  R&D and Innovation
                </div>

                <div className="space-y-4">
                  <h2 className="text-3xl md:text-4xl lg:text-5xl font-black text-[#0D304D] leading-tight select-none" style={{ fontFamily: 'var(--font-manrope), sans-serif' }}>
                    Innovation Today, <br className="hidden md:inline" />Healthier Tomorrow
                  </h2>
                  <div className="flex items-center gap-1">
                    <div className="w-14 h-0.75 bg-[#1E40AF] rounded-full"></div>
                    <div className="w-1.25 h-1.25 bg-[#1E40AF] rounded-full"></div>
                  </div>
                </div>

                <p className="text-sm md:text-base text-[#475569] leading-relaxed max-w-135">
                  Our R&D team is dedicated to discovering new molecules and improving existing formulations to address complex global health challenges with molecular precision.
                </p>

                {/* Cards Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8">
                  {[
                    { title: 'New Molecules', icon: 'hub' },
                    { title: 'Advanced Research', icon: 'science' },
                    { title: 'Better Formulations', icon: 'bar_chart' },
                    { title: 'Healthier Lives', icon: 'verified_user' }
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-white border border-[#E2E8F0] shadow-[0_4px_20px_rgba(37,99,235,0.03)] p-5 rounded-2xl flex flex-col items-center justify-center text-center transition-all duration-300 hover:scale-[1.04] hover:shadow-[0_10px_30px_rgba(37,99,235,0.08)] hover:border-blue-200 group"
                    >
                      <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mb-3 group-hover:scale-108 transition-transform duration-300">
                        <span className="material-symbols-outlined text-2xl font-light">{item.icon}</span>
                      </div>
                      <h4 className="font-extrabold text-[11px] md:text-xs text-[#0F172A] tracking-tight">{item.title}</h4>
                    </div>
                  ))}
                </div>

                {/* Discover Button */}
                <div className="pt-2">
                  <a
                    href="#contact"
                    onClick={scrollToContact}
                    className="inline-flex items-center gap-6 h-12 pl-6 pr-1.5 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white rounded-full font-bold text-xs tracking-wider transition-all shadow-md hover:shadow-lg group w-fit"
                  >
                    <span>Discover Our R&D</span>
                    <span className="w-10 h-10 rounded-full bg-white text-[#1E40AF] flex items-center justify-center group-hover:translate-x-0.5 transition-transform shadow-xs">
                      <span className="material-symbols-outlined text-lg">arrow_forward</span>
                    </span>
                  </a>
                </div>
              </div>

              {/* Right Column */}
              <div className="lg:col-span-5 relative flex justify-center items-center">
                {/* Rotating dashed outer ring */}
                <div className="absolute w-90 h-90 border-[1.5px] border-dashed border-[#2563EB]/20 rounded-full animate-[spin_40s_linear_infinite] pointer-events-none select-none"></div>

                {/* Static decorative points on the dashed ring */}
                <div className="absolute w-90 h-90 rounded-full pointer-events-none select-none">
                  <div className="absolute top-[12%] left-[12%] w-2 h-2 bg-[#2563EB]/70 rounded-full"></div>
                  <div className="absolute bottom-[20%] right-[10%] w-2 h-2 bg-[#2563EB]/70 rounded-full"></div>
                  <div className="absolute top-[50%] right-0 translate-x-1 w-2.5 h-2.5 bg-[#2563EB] rounded-full shadow-sm"></div>
                </div>

                {/* Inner solid border wrapper */}
                <div className="relative p-3.5 rounded-full border border-[#2563EB]/15 z-10 bg-white/10 backdrop-blur-2xs">
                  {/* The main circular image container */}
                  <div className="w-75 h-75 md:w-80 md:h-80 rounded-full overflow-hidden border-[6px] border-white shadow-2xl relative">
                    {/* Light blue border glow inside the white border */}
                    <div className="absolute inset-0 rounded-full border-2 border-[#2563EB]/40 z-10 pointer-events-none"></div>
                    <img
                      src="https://images.unsplash.com/photo-1576086213369-97a306d36557?q=80&w=400&auto=format&fit=crop"
                      alt="R&D Scientists"
                      className="w-full h-full object-cover transition-transform duration-700 hover:scale-108"
                    />
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* WHY CHOOSE CATLIN */}
        <section className="bg-linear-to-b from-[#FAFBFD] to-[#FFFFFF] py-24 px-6 md:px-12 border-t border-[#E2E8F0] relative overflow-hidden">
          {/* Background DNA double helix on the left */}
          <img
            src="/assets/about_dna_bg.png"
            className="absolute left-[-7rem] top-4 w-[28rem] h-auto opacity-[0.32] pointer-events-none select-none z-0 animate-about-mol-left"
            alt="DNA Helix Decor"
          />
          {/* Background floating capsule pill on the right */}
          <img
            src="/assets/about_pill.png"
            className="absolute right-[-7rem] top-16 w-80 h-auto opacity-[0.30] rotate-[25deg] pointer-events-none select-none z-0 animate-about-pill"
            alt="Pill Decor"
          />

          {/* Subtle dotted mesh wave at the bottom */}
          <div className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none z-0 opacity-[0.35] select-none pointer-events-none">
            <svg className="relative block w-full h-[60px]" viewBox="0 0 1200 120" preserveAspectRatio="none">
              <path d="M0,0 C150,90 350,20 500,60 C650,100 850,30 1000,70 C1150,110 1200,90 1200,90 L1200,120 L0,120 Z" fill="url(#choose-dot-pattern)"></path>
              <defs>
                <pattern id="choose-dot-pattern" width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.5" fill="#3B82F6" opacity="0.2"></circle>
                </pattern>
              </defs>
            </svg>
          </div>

          <div className="max-w-7xl mx-auto animate-on-scroll relative z-10">
            <div className="text-center max-w-144 mx-auto mb-20">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#EFF6FF] text-[#2563EB] rounded-full text-xs font-bold uppercase tracking-wider mb-4">
                <span className="material-symbols-outlined text-base">verified_user</span>
                Why Choose Catlin
              </div>

              <h2 className="text-4xl md:text-5xl font-black text-[#0F172A] leading-tight">
                Committed to <span className="text-[#2563EB]">Quality</span>,<br className="hidden md:inline" /> Dedicated to <span className="text-[#2563EB]">You</span>
              </h2>

              {/* Accent double bar divider */}
              <div className="flex justify-center items-center gap-1.5 mt-5">
                <div className="w-8 h-1 bg-[#2563EB] rounded-full"></div>
                <div className="w-2.5 h-1 bg-[#2563EB] rounded-full"></div>
                <div className="w-8 h-1 bg-[#2563EB] rounded-full"></div>
              </div>

              <p className="text-sm md:text-base text-[#64748B] mt-5 leading-relaxed font-medium">
                Delivering pharmaceutical excellence you can trust.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 relative z-10">
              {[
                { number: '01', title: 'Quality Assurance', desc: 'Stringent quality control processes at every step for your safety and peace of mind.', icon: 'verified' },
                { number: '02', title: 'Affordable Healthcare', desc: 'Ensuring advanced formulations remain accessible and affordable for all.', icon: 'volunteer_activism' },
                { number: '03', title: 'Global Presence', desc: 'Globally operating products across 50+ countries with a strong distribution network.', icon: 'public' },
                { number: '04', title: 'Customer Trust', desc: 'Built on reliability, transparency, and long-term relationships with our partners.', icon: 'diamond' }
              ].map((item, idx) => (
                <div key={idx} className="bg-white/80 backdrop-blur-xs border border-[#E2E8F0] p-8 pt-10 pb-8 rounded-3xl flex flex-col items-center text-center relative group hover:shadow-xl hover:border-blue-100 transition-all duration-300">
                  {/* Icon Container */}
                  <div className="w-16 h-16 rounded-full bg-blue-100/60 text-[#1E40AF] flex items-center justify-center mb-6 group-hover:scale-105 transition-transform duration-300">
                    <span className="material-symbols-outlined text-3xl font-light">{item.icon}</span>
                  </div>

                  {/* Line Divider */}
                  <div className="w-8 h-[2px] bg-[#2563EB] rounded-full mb-4"></div>

                  <h3 className="font-extrabold text-base text-[#0F172A] mb-3">{item.title}</h3>
                  <p className="text-xs text-[#64748B] leading-relaxed max-w-50 mx-auto">{item.desc}</p>

                  {/* Faint Step Number Watermark */}
                  <div className="text-3xl font-black text-[#F1F5F9] select-none mt-6 group-hover:text-blue-50/50 transition-colors duration-300">{item.number}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* REDESIGNED LATEST NEWS & JOIN OUR MISSION SECTION */}
        <section className="bg-linear-to-br from-[#F8FAFC] via-[#F1F5F9] to-[#FFFFFF] py-24 px-6 md:px-12 border-t border-[#E2E8F0] relative overflow-hidden">
          {/* Bottom-left dotted mesh background */}
          <div className="absolute bottom-6 left-6 w-24 h-24 opacity-[0.25] pointer-events-none select-none z-0">
            <svg className="w-full h-full" viewBox="0 0 100 100" fill="none">
              <defs>
                <pattern id="section-dot-pattern" width="10" height="10" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.2" fill="#3B82F6" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#section-dot-pattern)" />
            </svg>
          </div>

          <div className="max-w-7xl mx-auto animate-on-scroll relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">

              {/* Latest News Column */}
              <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
                <div className="space-y-6">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] rounded-full text-xs font-bold uppercase tracking-wider w-fit">
                    <span className="material-symbols-outlined text-sm font-bold">newspaper</span>
                    Latest News
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-2">
                      <h3 className="font-black text-3xl md:text-4xl text-[#0D304D] leading-tight" style={{ fontFamily: 'var(--font-manrope), sans-serif' }}>
                        Stay Updated with <span className="text-[#1E40AF]">Catlin</span>
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed max-w-105">
                        Discover our latest announcements, product launches, and milestones.
                      </p>
                    </div>

                    <Link
                      href="/blogs"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] hover:bg-blue-100/60 rounded-full text-xs font-bold transition-all h-10 w-fit shrink-0 group/btn shadow-xs"
                    >
                      <span>View All Articles</span>
                      <span className="material-symbols-outlined text-sm transition-transform group-hover/btn:translate-x-0.5">arrow_forward</span>
                    </Link>
                  </div>
                </div>

                <div className="space-y-6 flex-1 flex flex-col justify-center">
                  {[
                    {
                      date: 'May 15, 2025',
                      title: 'Catlin Pharma expands its manufacturing capacity',
                      desc: 'Introducing automated reactor lines to meet growing global contract supply constraints.',
                      img: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=300&auto=format&fit=crop',
                      icon: 'event'
                    },
                    {
                      date: 'May 05, 2025',
                      title: 'New product launch in anti-infective range',
                      desc: 'Strengthening our anti-bacterial pipeline with regulatory approvals in key territories.',
                      img: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?q=80&w=300&auto=format&fit=crop',
                      icon: 'science'
                    }
                  ].map((news, idx) => (
                    <div key={idx} className="bg-white border border-[#E2E8F0] p-6 rounded-2xl flex flex-col sm:flex-row gap-6 hover:shadow-md hover:border-blue-100 transition-all duration-300 relative group">
                      <div className="relative shrink-0 select-none">
                        <div className="w-full sm:w-32 h-44 sm:h-24 md:w-36 md:h-28 rounded-2xl overflow-hidden bg-blue-100/60">
                          <img
                            src={news.img}
                            alt={news.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        {/* Floating badge */}
                        <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white border border-[#E2E8F0] rounded-full flex items-center justify-center text-[#1D4ED8] shadow-md z-10 transition-transform group-hover:scale-105">
                          <span className="material-symbols-outlined text-base">{news.icon}</span>
                        </div>
                      </div>
                      <div className="flex flex-col justify-between flex-1">
                        <div>
                          <div className="text-[10px] md:text-[11px] font-bold text-[#2563EB] tracking-wider uppercase mb-1">{news.date}</div>
                          <h4 className="font-extrabold text-sm md:text-base text-[#0F172A] mb-1.5 leading-snug group-hover:text-[#1E40AF] transition-colors">
                            <Link href="/blogs">{news.title}</Link>
                          </h4>
                          <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed mb-3">{news.desc}</p>
                        </div>
                        <Link href="/blogs" className="inline-flex items-center gap-1.5 text-xs text-[#1E40AF] font-bold hover:underline w-fit">
                          <span>Read More</span>
                          <span className="material-symbols-outlined text-[10px] font-bold">arrow_forward</span>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Join Our Mission / Careers Column */}
              <div id="careers" className="lg:col-span-6 bg-linear-to-br from-[#FFFFFF] to-[#F1F5F9] border border-[#E2E8F0] p-8 md:p-12 rounded-4xl flex flex-col justify-between shadow-xs relative overflow-hidden group select-none">
                {/* Background decorative elements */}
                <img
                  src="/assets/about_dna_bg.png"
                  className="absolute right-[-4rem] top-[-2rem] w-80 h-auto opacity-[0.20] rotate-[15deg] pointer-events-none select-none z-0 transition-transform duration-700 group-hover:rotate-[18deg]"
                  alt="DNA decor"
                />
                <img
                  src="https://images.unsplash.com/photo-1579165466541-71322197c595?q=80&w=400&auto=format&fit=crop"
                  className="absolute right-[-2.5rem] bottom-[-2.5rem] w-64 h-auto opacity-[0.80] pointer-events-none select-none z-0 mix-blend-multiply"
                  alt="Flask"
                />
                <img
                  src="/assets/about_molecule_right.png"
                  className="absolute right-[32%] bottom-12 w-20 h-auto opacity-[0.22] pointer-events-none select-none z-0 animate-about-mol-right"
                  alt="Molecule"
                />

                <div className="space-y-6 relative z-10">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] rounded-full text-xs font-bold uppercase tracking-wider w-fit">
                    <span className="material-symbols-outlined text-sm font-bold">work</span>
                    Careers
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-black text-3xl md:text-4xl text-[#0D304D]" style={{ fontFamily: 'var(--font-manrope), sans-serif' }}>
                      Join Our <span className="text-[#1E40AF]">Mission</span>
                    </h3>
                    <div className="w-10 h-[3px] bg-[#1E40AF] rounded-full"></div>
                  </div>

                  <p className="text-sm md:text-base text-[#475569] leading-relaxed max-w-112">
                    Be a part of a global team that is passionate about making healthcare accessible, reliable, and precise. Discover a platform to excel and grow with us.
                  </p>

                  {/* Doctor Avatars visual */}
                  <div className="flex items-center gap-3 pt-4">
                    <div className="flex -space-x-2">
                      <img src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=100&h=100&fit=crop" className="w-9 h-9 rounded-full border-2 border-white object-cover shadow-sm" alt="Doctor" />
                      <img src="https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=80&w=100&h=100&fit=crop" className="w-9 h-9 rounded-full border-2 border-white object-cover shadow-sm" alt="Doctor" />
                      <img src="https://images.unsplash.com/photo-1537368910025-700350fe46c7?q=80&w=100&h=100&fit=crop" className="w-9 h-9 rounded-full border-2 border-white object-cover shadow-sm" alt="Doctor" />
                      <div className="w-9 h-9 rounded-full border-2 border-white bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center text-[10px] font-black shadow-sm z-10">
                        +500
                      </div>
                    </div>
                    <span className="text-xs text-[#64748B] font-bold">Join 500+ colleagues worldwide</span>
                  </div>
                </div>

                <div className="pt-10 relative z-10">
                  <Link
                    href="/careers"
                    className="inline-flex items-center gap-6 h-12 pl-6 pr-1.5 bg-[#1E40AF] hover:bg-[#1E3A8A] text-white rounded-full font-bold text-xs tracking-wider transition-all shadow-md hover:shadow-lg group w-fit"
                  >
                    <span>View Openings</span>
                    <span className="w-10 h-10 rounded-full bg-white text-[#1E40AF] flex items-center justify-center group-hover:translate-x-0.5 transition-transform shadow-xs">
                      <span className="material-symbols-outlined text-lg">arrow_forward</span>
                    </span>
                  </Link>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* INQUIRY / CONTACT SECTION */}
        <section id="contact" className="max-w-7xl mx-auto px-6 md:px-12 py-20 animate-on-scroll">
          <div className="bg-[#FAFBFD] border border-[#E2E8F0] p-8 md:p-12 lg:p-16 rounded-4xl shadow-xs relative overflow-hidden">
            {/* Background DNA double helix near center-right */}
            <img
              src="/assets/about_dna_bg.png"
              className="absolute right-[35%] top-[-2rem] w-96 h-auto opacity-[0.16] pointer-events-none select-none z-0 animate-about-mol-left"
              alt="DNA decor"
            />
            {/* Background floating glass molecule near center-bottom */}
            <img
              src="/assets/about_molecule_right.png"
              className="absolute left-[38%] bottom-10 w-28 h-auto opacity-[0.24] pointer-events-none select-none z-0 animate-about-mol-right"
              alt="Molecule decor"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch relative z-10">

              {/* Left Column - Contact Details */}
              <div className="lg:col-span-5 flex flex-col justify-between space-y-8 z-10 relative">
                <div className="space-y-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#EFF6FF] text-[#2563EB] rounded-full text-xs font-bold uppercase tracking-wider mb-2 w-fit">
                    <span className="material-symbols-outlined text-sm">chat_bubble</span>
                    Inquiries
                  </div>

                  <h2 className="text-4xl lg:text-5xl font-black text-[#0F172A] leading-tight">
                    Connect <br className="hidden lg:block" /><span className="text-[#2563EB]">with Us</span>
                  </h2>

                  {/* Line Divider */}
                  <div className="w-10 h-1 bg-[#2563EB] rounded-full my-5"></div>

                  <p className="text-xs md:text-sm text-[#64748B] leading-relaxed max-w-70">
                    Get expert advice or request product dossiers and commercial quotes.
                  </p>

                  {/* Visual detail list */}
                  <div className="space-y-4 pt-4">
                    {/* Our Location */}
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white border border-[#E2E8F0] shadow-xs flex items-center justify-center text-[#2563EB] shrink-0">
                        <span className="material-symbols-outlined text-xl">location_on</span>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-[#2563EB] uppercase tracking-wider">Our Location</div>
                        <div className="text-xs font-extrabold text-[#0F172A] mt-0.5">Mumbai, India 400093</div>
                      </div>
                    </div>

                    {/* Email Address */}
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white border border-[#E2E8F0] shadow-xs flex items-center justify-center text-[#2563EB] shrink-0">
                        <span className="material-symbols-outlined text-xl">mail</span>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-[#2563EB] uppercase tracking-wider">Email Address</div>
                        <div className="text-xs font-extrabold text-[#0F172A] mt-0.5">{settings.contact_email || 'info@catlinpharmaceuticals.com'}</div>
                      </div>
                    </div>

                    {/* Phone Number */}
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white border border-[#E2E8F0] shadow-xs flex items-center justify-center text-[#2563EB] shrink-0">
                        <span className="material-symbols-outlined text-xl">call</span>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-[#2563EB] uppercase tracking-wider">Phone Number</div>
                        <div className="text-xs font-extrabold text-[#0F172A] mt-0.5">{settings.contact_phone || '+91 12345 67890'}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Card (Prefer email?) */}
                <div className="bg-[#EFF6FF] border border-[#DBEAFE] p-4 rounded-2xl flex items-center justify-between shadow-xs max-w-sm mt-8">
                  <div className="w-10 h-10 rounded-full bg-[#1E40AF] text-white flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-lg">mail</span>
                  </div>
                  <div className="ml-3 flex-1">
                    <div className="text-xs font-extrabold text-[#0F172A]">Prefer email?</div>
                    <div className="text-[10px] text-[#64748B] mt-0.5 leading-snug">
                      Drop us a message directly at <a href={`mailto:${settings.contact_email || 'info@catlinpharmaceuticals.com'}`} className="text-[#2563EB] hover:underline font-bold">{settings.contact_email || 'info@catlinpharmaceuticals.com'}</a>
                    </div>
                  </div>
                  <a href={`mailto:${settings.contact_email || 'info@catlinpharmaceuticals.com'}`} className="w-8 h-8 rounded-full bg-white text-[#2563EB] flex items-center justify-center shadow-xs shrink-0 hover:bg-[#F8FAFC] transition-colors">
                    <span className="material-symbols-outlined text-xs font-bold">arrow_forward</span>
                  </a>
                </div>
              </div>

              {/* Right Column - Inquiry Card */}
              <div className="lg:col-span-7 z-10 relative">
                <div className="bg-white border border-[#E2E8F0] p-8 md:p-10 rounded-3xl shadow-lg relative flex flex-col justify-between">
                  <div>
                    <div className="flex items-center mb-8">
                      <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-xl">edit_note</span>
                      </div>
                      <div className="ml-4">
                        <h3 className="font-extrabold text-lg text-[#0F172A]">Send an Inquiry</h3>
                        <p className="text-[11px] text-[#64748B] mt-0.5 leading-relaxed">
                          Our team will connect with you as soon as possible. <span className="text-[#2563EB] font-bold">24 Hours.</span>
                        </p>
                      </div>
                    </div>

                    {submitMessage && (
                      <div className={`p-4 rounded-xl mb-4 text-xs font-semibold ${submitMessage.includes('successfully') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                        {submitMessage}
                      </div>
                    )}

                    <form className="space-y-4" onSubmit={handleSubmit}>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#94A3B8]">person</span>
                          <input
                            className="w-full pl-9 pr-4 py-3 bg-[#FCFDFE] border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] rounded-xl text-xs outline-none transition-all placeholder:text-[#94A3B8] text-[#0F172A] font-medium"
                            name="name"
                            placeholder="Your Name"
                            type="text"
                            required
                          />
                        </div>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#94A3B8]">mail</span>
                          <input
                            className="w-full pl-9 pr-4 py-3 bg-[#FCFDFE] border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] rounded-xl text-xs outline-none transition-all placeholder:text-[#94A3B8] text-[#0F172A] font-medium"
                            name="email"
                            placeholder="Your Email"
                            type="email"
                            required
                          />
                        </div>
                      </div>

                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#94A3B8]">work</span>
                        <input
                          className="w-full pl-9 pr-4 py-3 bg-[#FCFDFE] border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] rounded-xl text-xs outline-none transition-all placeholder:text-[#94A3B8] text-[#0F172A] font-medium"
                          name="productName"
                          placeholder="Product Interest (Optional)"
                          type="text"
                        />
                      </div>

                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3.5 top-4 text-sm text-[#94A3B8]">chat</span>
                        <textarea
                          className="w-full pl-9 pr-4 py-3 bg-[#FCFDFE] border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] rounded-xl text-xs outline-none transition-all placeholder:text-[#94A3B8] text-[#0F172A] font-medium resize-none"
                          name="message"
                          placeholder="Message details..."
                          rows={5}
                          required
                        ></textarea>
                      </div>

                      <button
                        className="w-full py-3.5 bg-[#2563EB] hover:bg-[#1E40AF] text-white rounded-xl font-bold text-xs transition-all shadow-md shadow-blue-500/10 hover:shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                        type="submit"
                        disabled={submitLoading}
                      >
                        <span className="material-symbols-outlined text-sm">send</span>
                        {submitLoading ? 'Sending Inquiry...' : 'Submit Inquiry'}
                      </button>
                    </form>

                    {/* Secure Disclaimer Footnote */}
                    <div className="flex items-center justify-center gap-1.5 mt-4 text-[10px] text-[#94A3B8]">
                      <span className="material-symbols-outlined text-xs">verified_user</span>
                      <span>Your information is secure and confidential.</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="w-full pt-16 pb-8 px-6 md:px-12 bg-white border-t border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto">

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-8">
            {/* Logo and Description */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <img src="/assets/catlin_logo.png" alt="Catlin Logo" className="w-10 h-10 object-contain" />
                <div>
                  <div className="font-black text-[#0F172A] tracking-wider uppercase text-lg leading-none">CATLIN</div>
                  <div className="text-[10px] font-bold text-[#64748B] tracking-widest uppercase mt-0.5 leading-none">PHARMACEUTICALS</div>
                </div>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Advancing healthcare through innovation, quality, and commitment. We deliver safe, effective, and affordable medicines improving lives worldwide.
              </p>

              {/* Social links */}
              <div className="flex gap-3 pt-4">
                <a href="#" className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center hover:bg-[#2563EB] hover:text-white transition-all text-[#1E40AF] group shadow-xs">
                  <svg className="w-4 h-4 group-hover:text-white transition-colors" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                  </svg>
                </a>
                <a href="#" className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center hover:bg-[#2563EB] hover:text-white transition-all text-[#1E40AF] group shadow-xs">
                  <svg className="w-4 h-4 group-hover:text-white transition-colors" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
                  </svg>
                </a>
                <a href="#" className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center hover:bg-[#2563EB] hover:text-white transition-all text-[#1E40AF] group shadow-xs">
                  <svg className="w-4 h-4 group-hover:text-white transition-colors" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a href="#" className="w-9 h-9 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center hover:bg-[#2563EB] hover:text-white transition-all text-[#1E40AF] group shadow-xs">
                  <svg className="w-4 h-4 group-hover:text-white transition-colors" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-extrabold text-[#1E40AF] text-xs tracking-wider uppercase mb-2">Quick Links</h4>
              <div className="w-6 h-0.5 bg-[#2563EB] rounded-full mb-6"></div>
              <ul className="space-y-3.5 text-xs font-bold text-[#475569]">
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><Link href="/">Home</Link></li>
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><Link href="/about">About Us</Link></li>
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><a href="#products">Our Products</a></li>
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><a href="#journey">Manufacturing</a></li>
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><a href="#why-choose">Quality</a></li>
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><Link href="/careers">Careers</Link></li>
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><a href="#contact">Contact Us</a></li>
              </ul>
            </div>

            {/* Our Products */}
            <div>
              <h4 className="font-extrabold text-[#1E40AF] text-xs tracking-wider uppercase mb-2">Our Products</h4>
              <div className="w-6 h-0.5 bg-[#2563EB] rounded-full mb-6"></div>
              <ul className="space-y-3.5 text-xs font-bold text-[#475569]">
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><Link href="/tablets">Tablets</Link></li>
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><Link href="/capsules">Capsules</Link></li>
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><Link href="/injectables">Injectables</Link></li>
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><Link href="/syrups">Syrups</Link></li>
                <li className="flex items-center gap-2 hover:text-[#2563EB] transition-colors"><span className="material-symbols-outlined text-[10px] font-black text-[#2563EB]">chevron_right</span><Link href="/products">Other Products</Link></li>
              </ul>
            </div>

            {/* Contact Us */}
            <div>
              <h4 className="font-extrabold text-[#1E40AF] text-xs tracking-wider uppercase mb-2">Contact Us</h4>
              <div className="w-6 h-0.5 bg-[#2563EB] rounded-full mb-6"></div>

              <div className="space-y-4">
                {/* Location row */}
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] shrink-0">
                    <span className="material-symbols-outlined text-base">location_on</span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#0F172A]">Catlin Pharmaceuticals</div>
                    <div className="text-[11px] text-[#64748B] mt-0.5">Mumbai, India 400060</div>
                  </div>
                </div>

                {/* Email row */}
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] shrink-0">
                    <span className="material-symbols-outlined text-base">mail</span>
                  </div>
                  <a href={`mailto:${settings.contact_email || 'info@catlinpharmaceuticals.com'}`} className="text-[11px] text-[#64748B] hover:text-[#2563EB] transition-colors font-semibold self-center break-all">
                    {settings.contact_email || 'info@catlinpharmaceuticals.com'}
                  </a>
                </div>

                {/* Phone row */}
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] shrink-0">
                    <span className="material-symbols-outlined text-base">call</span>
                  </div>
                  <a href={`tel:${settings.contact_phone || '+911234567890'}`} className="text-[11px] text-[#64748B] hover:text-[#2563EB] transition-colors font-semibold self-center">
                    {settings.contact_phone || '+91 12345 67890'}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Stay Updated Newsletter Banner */}
          <div className="bg-[#FAFBFD] border-y border-[#E2E8F0] py-8 my-10 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 px-6 md:px-12 rounded-2xl shadow-xs">
            {/* Background 3D glass molecule and pill */}
            <img
              src="/assets/about_molecule_right.png"
              className="absolute right-[15%] top-[-1.5rem] w-32 h-auto opacity-[0.24] pointer-events-none select-none z-0 animate-about-mol-right"
              alt="Molecule"
            />
            <img
              src="/assets/about_pill.png"
              className="absolute right-[4%] bottom-[-1.5rem] w-24 h-auto opacity-[0.20] rotate-[15deg] pointer-events-none select-none z-0 animate-about-pill"
              alt="Pill"
            />

            <div className="flex items-center gap-4 relative z-10 w-full md:w-auto">
              <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0 shadow-xs">
                <span className="material-symbols-outlined text-xl">mail</span>
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-[#0F172A]">Stay Updated</h3>
                <p className="text-[11px] text-[#64748B] mt-0.5 max-w-80 md:max-w-105">
                  Subscribe to our newsletter to get the latest updates on our products and innovations.
                </p>
              </div>
            </div>

            <div className="relative max-w-80 md:max-w-95 w-full flex items-center z-10">
              <input
                type="email"
                placeholder="Enter your email address"
                className="w-full pl-5 pr-28 py-3 bg-white border border-[#E2E8F0] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] rounded-full text-[11px] outline-none transition-all placeholder:text-[#94A3B8] text-[#0F172A] font-semibold shadow-xs"
              />
              <button className="absolute right-1 top-1 bottom-1 bg-[#1E40AF] hover:bg-[#1D4ED8] text-white px-5 rounded-full font-bold text-[10px] flex items-center gap-1 transition-all">
                Subscribe
                <span className="material-symbols-outlined text-xs">arrow_forward</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
            <p className="text-[11px] font-semibold text-[#64748B] text-center md:text-left">
              © 2025 Catlin Pharmaceuticals. All rights reserved.
            </p>

            <div className="flex items-center gap-3 text-[11px] font-bold text-[#64748B]">
              <a href="#" className="hover:text-[#2563EB] transition-colors">Privacy Policy</a>
              <span className="text-[#E2E8F0]">|</span>
              <a href="#" className="hover:text-[#2563EB] transition-colors">Terms & Conditions</a>
              <span className="text-[#E2E8F0]">|</span>
              <a href="#" className="hover:text-[#2563EB] transition-colors">Sitemap</a>
            </div>

            {/* WHO-GMP Certified badge */}
            <div className="flex items-center gap-2 border border-[#DBEAFE] bg-[#F0F7FF] px-4 py-2 rounded-xl shadow-xs">
              <svg className="w-8 h-8 text-[#1E40AF]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <div>
                <div className="text-[9px] font-bold text-[#1E40AF] tracking-wider uppercase leading-none">WHO-GMP</div>
                <div className="text-[9px] font-bold text-[#1E40AF] tracking-wider uppercase leading-none mt-0.5">Certified</div>
              </div>
            </div>
          </div>

        </div>
      </footer>
    </div>
  );
}

export default Home;
