"use client";

import Render from '../three/Render';

/** Turns its content a little towards the pointer */
export const Tilt = ({ children, className = '' }) => {
  const move = (e) => {
    if (e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 12}deg`);
    e.currentTarget.style.setProperty('--rx', `${((e.clientY - box.top) / box.height - 0.5) * -9}deg`);
  };
  const rest = (e) => { e.currentTarget.style.setProperty('--ry', '0deg'); e.currentTarget.style.setProperty('--rx', '0deg'); };
  return <div className={`tilt ${className}`} onPointerMove={move} onPointerLeave={rest}>{children}</div>;
};

/* Each page is its own poster: a field, and one shape that carries the object. The shape stays pale, because objects wear the brand colour. */
const POSTERS = {
  disc: { field: 'on-colour bg-brand text-on-brand', shape: 'bg-white w-[150vw] left-1/2 -translate-x-1/2 top-0 aspect-square rounded-full lg:w-[58vw] lg:left-auto lg:translate-x-0 lg:-right-[9vw] lg:-top-[6vw]' },
  capsule: { field: 'bg-foil text-ink', shape: 'bg-foil-deep w-[130vw] h-[58vw] rounded-full left-[8vw] top-[14vw] -rotate-[24deg] lg:w-[68vw] lg:h-[27vw] lg:left-auto lg:-right-[16vw] lg:top-[7vw]' },
  dawn: { field: 'on-colour bg-secondary text-white', shape: 'bg-foil-deep w-[130vw] left-1/2 -translate-x-1/2 top-[6vw] aspect-square rounded-full lg:w-[52vw] lg:left-auto lg:translate-x-0 lg:right-[2vw] lg:top-[5vw]' },
  hanging: { field: 'on-colour bg-brand text-on-brand', shape: 'bg-white w-[76vw] h-[94%] left-1/2 -translate-x-1/2 top-0 rounded-b-full lg:w-[32vw] lg:left-auto lg:translate-x-0 lg:right-[10vw]' },
};

/** Opening of every inner page. look = one of POSTERS */
export default function PageHero({ title, text, render, look = 'disc', children }) {
  const { field, shape } = POSTERS[look];
  return (
    <section className={`${field} overflow-hidden mt-18`}>
      <div className="max-w-[90rem] mx-auto px-5 md:px-10 grid lg:grid-cols-[1.15fr_1fr] lg:min-h-[min(38rem,74vh)]">
        <div className="relative z-10 pt-14 pb-10 lg:py-20 flex flex-col">
          <h1 className={`title text-[clamp(3.25rem,7.2vw,7.5rem)] break-words hyphens-auto ${title.length > 22 ? 'lg:text-[5.2vw]' : ''}`}>{title}</h1>
          <div className="lg:mt-auto lg:max-w-[34vw]">
            {text && <p className="mt-7 max-w-lg text-lg md:text-xl leading-relaxed">{text}</p>}
            {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
          </div>
        </div>
        {render && (
          <div className="relative min-h-[78vw] lg:min-h-0">
            <span aria-hidden="true" className={`absolute ${shape}`} />
            <Tilt className={`absolute inset-x-0 mx-auto ${look === 'hanging' ? 'top-0 w-[58vw] lg:w-[25vw] lg:left-auto lg:right-[13.5vw]' : 'bottom-0 lg:-bottom-6 w-[86vw] max-w-2xl lg:w-[46vw] lg:-left-[4vw] lg:right-auto'}`}>
              <Render name={render} priority />
            </Tilt>
          </div>
        )}
      </div>
    </section>
  );
}
