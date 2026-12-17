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

/** Opening of every inner page: the name of the page and one object. hanging = the object comes down from the header. */
export default function PageHero({ title, text, render, tone, hanging = false, children }) {
  return (
    <section className="bg-foil pt-16 overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 md:px-10 grid lg:grid-cols-[1.1fr_1fr] gap-x-10 items-center">
        <div className={`py-12 lg:py-20 ${render ? '' : 'lg:col-span-2'}`}>
          <h1 className="title text-5xl md:text-7xl text-ink break-words hyphens-auto">{title}</h1>
          {text && <p className="mt-6 max-w-xl text-lg text-muted leading-relaxed">{text}</p>}
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
        {render && (
          <Tilt className={`justify-self-center w-full ${hanging ? 'self-start max-w-80 lg:max-w-sm max-lg:order-first max-lg:max-w-48' : 'max-w-md lg:max-w-xl max-lg:-mt-10 max-lg:pb-4'}`}>
            <Render name={render} tone={tone} priority />
          </Tilt>
        )}
      </div>
    </section>
  );
}
