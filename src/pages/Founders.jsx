import React from 'react';

const Founders = () => {
  const founders = [
    {
      id: 1,
      name: 'Dr. Sarah Catlin',
      role: 'Chief Executive Officer & Founder',
      bio: 'Dr. Catlin holds a Ph.D. in Molecular Pharmacology. With over 20 years of experience in the pharmaceutical industry, she leads the strategic vision of Catlin Pharmaceuticals, focusing on innovative therapeutic solutions.',
      image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300&h=300'
    },
    {
      id: 2,
      name: 'Michael Chen, M.D.',
      role: 'Chief Medical Officer & Co-Founder',
      bio: 'A board-certified physician with extensive experience in clinical trials and regulatory affairs. Dr. Chen oversees our clinical development programs, ensuring the highest standards of patient safety and efficacy.',
      image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=300&h=300'
    },
    {
      id: 3,
      name: 'Elena Rodriguez, MBA',
      role: 'Chief Operating Officer & Co-Founder',
      bio: 'Elena brings 15 years of operational leadership in global supply chain management. She ensures our state-of-the-art manufacturing facilities deliver uncompromising quality worldwide.',
      image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=300&h=300'
    }
  ];

  return (
    <main className="flex-grow pt-[100px] pb-xl px-margin-mobile md:px-margin-desktop max-w-[1440px] mx-auto w-full">
      <div className="mb-xl text-center md:text-left mt-lg">
        <div className="inline-flex items-center justify-center bg-surface-container-low text-on-surface-variant px-4 py-1 rounded-full mb-4 border border-outline-variant/30">
          <span className="material-symbols-outlined text-sm mr-2">groups</span>
          <span className="font-label-md text-label-md uppercase tracking-widest">Leadership</span>
        </div>
        <h1 className="font-display-lg-mobile md:font-display-lg text-display-lg-mobile md:text-display-lg text-primary mb-4">Our Founders</h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant max-w-3xl">Meet the visionary minds behind Catlin Pharmaceuticals. Our leadership team is dedicated to advancing global health outcomes through rigorous science, operational excellence, and a commitment to better healthcare.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter mt-12">
        {founders.map((founder) => (
          <div key={founder.id} className="glass-panel p-lg rounded-2xl flex flex-col items-center text-center hover:-translate-y-2 transition-transform duration-300 shadow-sm hover:shadow-xl bg-white/50 backdrop-blur-md">
            <div className="w-40 h-40 rounded-full overflow-hidden mb-6 border-4 border-surface shadow-md">
              <img src={founder.image} alt={founder.name} className="w-full h-full object-cover" />
            </div>
            <h3 className="font-headline-md text-headline-md text-primary mb-2">{founder.name}</h3>
            <p className="font-label-md text-label-md text-secondary uppercase tracking-widest mb-4">{founder.role}</p>
            <p className="font-body-md text-body-md text-on-surface-variant">{founder.bio}</p>
          </div>
        ))}
      </div>
    </main>
  );
};

export default Founders;
