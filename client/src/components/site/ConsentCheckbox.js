import Link from 'next/link';

/** Required on every public form: visitors agree to the privacy policy before sending personal data. */
export default function ConsentCheckbox() {
  return (
    <label className="flex items-start gap-2.5 text-xs text-[#475569] leading-relaxed cursor-pointer">
      <input type="checkbox" name="consent" required className="mt-0.5 w-4 h-4 accent-secondary shrink-0" />
      <span>
        I agree that my details may be used to answer this request, as described in the{' '}
        <Link href="/privacy-policy" target="_blank" className="text-secondary font-semibold underline">privacy policy</Link>.
      </span>
    </label>
  );
}
