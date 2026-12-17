/**
 * An object rendered in Blender (design/blender). It wears the customer's colour: the first picture never changes,
 * and the colour lies over it as strongly as the second picture says. tone = brand, secondary or accent.
 */
const SIZES = {
  about: [1400, 1500], careers: [1200, 1500], dealers: [1500, 1100], founders: [1500, 1200], hero: [860, 860], line: [2000, 1150], login: [1300, 1500],
};

export default function Render({ name, tone = 'brand', alt = '', priority = false, className = '', style }) {
  const [width, height] = SIZES[name] || [1200, 1200];
  return (
    <span className={`render ${className}`} style={{ aspectRatio: `${width} / ${height}`, '--tint': `url(/3d/${name}.tint.webp)`, ...style }}>
      <img src={`/3d/${name}.webp`} width={width} height={height} alt={alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} draggable={false} />
      <span aria-hidden="true" style={{ background: `var(--color-${tone})` }} />
    </span>
  );
}

const KINDS = [
  [/tablet|pill|tab\b/, 'tablets'], [/capsule|softgel/, 'capsules'], [/inject|vial|ampoule|infusion|critical/, 'injectables'], [/syrup|suspension|liquid|tonic/, 'syrups'],
  [/cream|ointment|gel|derma|lotion|skin/, 'creams'], [/drop|eye|ear|nasal|ophthal/, 'drops'], [/powder|sachet|nutra|protein/, 'formulation'],
];
const OTHERS = ['strip', 'carton', 'capsules', 'tablets', 'drops', 'syrups'];

/** The object that shows a product group: by its name, otherwise one after the other */
export const renderFor = (name = '', position = 0) => KINDS.find(([words]) => words.test(name.toLowerCase()))?.[1] || OTHERS[position % OTHERS.length];
