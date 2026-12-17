/** The company logo, or its first letter until a logo is set in Admin > Settings. */
export default function BrandLogo({ brand, className = '' }) {
  if (brand.logo) return <img src={brand.logo} alt="" className={`w-auto object-contain ${className}`} />;
  return (
    <span aria-hidden="true" className={`aspect-square rounded-full bg-secondary text-white font-bold text-lg inline-flex items-center justify-center shrink-0 ${className}`}>
      {brand.name.charAt(0).toUpperCase()}
    </span>
  );
}
