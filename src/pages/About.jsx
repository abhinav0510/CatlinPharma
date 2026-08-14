import React from 'react';
import { useSettings } from '../hooks/useSettings';

const About = () => {
  const { settings, loading } = useSettings();

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  // Extract custom fields (excluding titles)
  const customFieldKeys = Object.keys(settings).filter(
    key => key.startsWith('about_custom_') && !key.endsWith('_title')
  );

  return (
    <div className="flex flex-col font-body-md text-on-surface bg-surface min-h-screen pt-24">
      {/* Hero Section */}
      <section className="py-xl px-margin-mobile md:px-margin-desktop bg-surface-container-low relative overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3"></div>
        
        <div className="max-w-[1440px] mx-auto relative z-10 text-center">
          <span className="inline-block px-sm py-xs bg-primary/10 text-primary rounded-full font-label-md text-label-md mb-md">About Us</span>
          <h1 className="font-display-md-mobile text-display-md-mobile md:font-display-md md:text-display-md text-primary mb-lg">
            Discover Our Journey
          </h1>
          <div 
            className="max-w-3xl mx-auto font-body-lg text-body-lg text-on-surface-variant leading-relaxed prose prose-primary"
            dangerouslySetInnerHTML={{ __html: settings.about_company_details || "We are a leading pharmaceutical company committed to enhancing global healthcare by developing, manufacturing, and delivering high-quality, affordable medicines." }}
          />
        </div>
      </section>

      {/* Mission & Vision Section */}
      <section className="py-xl px-margin-mobile md:px-margin-desktop bg-surface relative z-20">
        <div className="max-w-[1440px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md md:gap-gutter">
            
            {/* Mission Card */}
            <div className="glass-panel p-lg rounded-2xl relative overflow-hidden group hover:shadow-lg transition-shadow duration-300">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-[100px] transition-transform duration-500 group-hover:scale-110"></div>
              <div className="relative z-10">
                <div className="w-14 h-14 bg-primary/10 text-primary rounded-xl flex items-center justify-center mb-md">
                  <span className="material-symbols-outlined text-3xl">track_changes</span>
                </div>
                <h2 className="font-headline-md text-headline-md text-primary mb-sm">Our Mission</h2>
                <div 
                  className="font-body-md text-body-md text-on-surface-variant whitespace-pre-wrap prose prose-sm prose-primary"
                  dangerouslySetInnerHTML={{ __html: settings.about_mission || "To improve the quality of life globally by providing innovative, safe, and cost-effective pharmaceutical solutions." }}
                />
              </div>
            </div>

            {/* Vision Card */}
            <div className="glass-panel p-lg rounded-2xl relative overflow-hidden group hover:shadow-lg transition-shadow duration-300">
              <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/5 rounded-bl-[100px] transition-transform duration-500 group-hover:scale-110"></div>
              <div className="relative z-10">
                <div className="w-14 h-14 bg-secondary/10 text-secondary rounded-xl flex items-center justify-center mb-md">
                  <span className="material-symbols-outlined text-3xl">visibility</span>
                </div>
                <h2 className="font-headline-md text-headline-md text-primary mb-sm">Our Vision</h2>
                <div 
                  className="font-body-md text-body-md text-on-surface-variant whitespace-pre-wrap prose prose-sm prose-primary"
                  dangerouslySetInnerHTML={{ __html: settings.about_vision || "To be a globally recognized pharmaceutical leader, admired for our quality, integrity, and continuous commitment to advancing healthcare." }}
                />
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Core Values Section */}
      <section className="py-xl px-margin-mobile md:px-margin-desktop bg-surface-container-low relative z-20">
        <div className="max-w-[1440px] mx-auto text-center">
          <span className="inline-block px-sm py-xs bg-primary/5 text-primary rounded-full font-label-md text-label-md mb-md">Principles</span>
          <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-primary mb-lg">Our Core Values</h2>
          
          <div className="glass-panel p-lg md:p-xl rounded-3xl text-left inline-block w-full max-w-4xl mx-auto shadow-sm">
            <div 
              className="font-body-lg text-body-lg text-on-surface-variant whitespace-pre-wrap leading-relaxed prose prose-primary"
              dangerouslySetInnerHTML={{ __html: settings.about_values || "Quality, Integrity, Innovation, Patient-Centricity, and Global Collaboration." }}
            />
          </div>
        </div>
      </section>

      {/* Dynamic Custom Fields Sections */}
      {customFieldKeys.length > 0 && (
        <section className="py-xl px-margin-mobile md:px-margin-desktop bg-surface relative z-20">
          <div className="max-w-[1440px] mx-auto space-y-xl">
            {customFieldKeys.map((key, index) => {
              const isEven = index % 2 === 0;
              const title = settings[`${key}_title`] || "Additional Information";
              const content = settings[key];

              if (!content) return null; // Skip empty sections

              return (
                <div key={key} className={`flex flex-col ${isEven ? 'md:flex-row' : 'md:flex-row-reverse'} gap-lg md:gap-xl items-center`}>
                  <div className="w-full md:w-1/2 flex justify-center">
                    {/* Decorative placeholder block since we don't have images for dynamic sections */}
                    <div className="w-full max-w-md aspect-square rounded-3xl bg-gradient-to-br from-surface-container-highest to-surface-container-lowest p-6 shadow-sm flex items-center justify-center relative overflow-hidden group">
                       <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                       <span className="material-symbols-outlined text-[120px] text-primary/20 group-hover:scale-110 transition-transform duration-500">
                         {isEven ? 'corporate_fare' : 'military_tech'}
                       </span>
                    </div>
                  </div>
                  <div className="w-full md:w-1/2">
                    <span className="inline-block px-sm py-xs bg-secondary/10 text-secondary rounded-full font-label-md text-label-md mb-md">Explore</span>
                    <h2 className="font-headline-md text-headline-md text-primary mb-md">{title}</h2>
                    <div 
                      className="font-body-md text-body-md text-on-surface-variant whitespace-pre-wrap leading-relaxed prose prose-sm prose-primary"
                      dangerouslySetInnerHTML={{ __html: content }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="py-xl px-margin-mobile md:px-margin-desktop bg-primary text-white text-center relative z-20 mb-xl rounded-3xl mx-margin-mobile md:mx-margin-desktop overflow-hidden">
        <div className="absolute inset-0 bg-secondary/10 mix-blend-overlay"></div>
        <div className="max-w-3xl mx-auto relative z-10 p-lg">
          <h2 className="font-headline-md text-headline-md mb-md">Ready to Connect With Us?</h2>
          <p className="font-body-md text-body-md text-white/80 mb-lg">
            Explore our vast range of products or get in touch with our team for more information.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="/#products" className="bg-white text-primary px-8 py-3 rounded-full font-label-md text-label-md hover:bg-white/90 transition-colors shadow-lg">
              View Products
            </a>
          </div>
        </div>
      </section>

    </div>
  );
};

export default About;
