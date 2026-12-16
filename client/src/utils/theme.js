/** Turns the three colours from Admin > Settings into the CSS variables of globals.css. Empty = default design. */
const isColour = (value) => /^#[0-9a-fA-F]{6}$/.test(value || '');
const mix = (colour, percent, other) => `color-mix(in srgb, ${colour} ${percent}%, ${other})`;

export const themeStyle = ({ theme_primary: primary, theme_dark: dark, theme_accent: accent }) => ({
  ...(isColour(primary) && {
    '--color-primary': primary,
    '--color-brand': primary,
    '--color-brand-dark': mix(primary, 85, 'black'),
    '--color-brand-50': mix(primary, 7, 'white'),
    '--color-brand-100': mix(primary, 15, 'white'),
    '--color-brand-200': mix(primary, 30, 'white'),
    '--color-brand-300': mix(primary, 50, 'white'),
    '--color-accent-end': primary,
  }),
  ...(isColour(dark) && {
    '--color-secondary': dark,
    '--color-secondary-dark': mix(dark, 85, 'black'),
  }),
  ...(isColour(accent) && {
    '--color-accent': accent,
    '--color-accent-light': mix(accent, 75, 'white'),
    '--color-accent-dark': mix(accent, 80, 'black'),
    '--color-accent-50': mix(accent, 10, 'white'),
    '--color-accent-200': mix(accent, 35, 'white'),
  }),
});
