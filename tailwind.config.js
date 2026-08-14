/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      "colors": {
          "primary": "#0B845C", // Deep green from MediNova
          "on-primary": "#ffffff",
          "primary-container": "#D1F4E0", // Light green touch
          "on-primary-container": "#03402A",
          
          "secondary": "#0A6EBD", // Light Blue touch
          "on-secondary": "#ffffff",
          "secondary-container": "#D6E8F9",
          "on-secondary-container": "#032B4F",
          
          "tertiary": "#14191d",
          "on-tertiary": "#ffffff",
          "tertiary-container": "#292e32",
          "on-tertiary-container": "#91959a",

          "surface": "#F9FAFB",
          "on-surface": "#1F2937",
          "surface-variant": "#E5E7EB",
          "on-surface-variant": "#4B5563",
          
          "background": "#F9FAFB",
          "on-background": "#1F2937",
          
          "outline": "#9CA3AF",
          "outline-variant": "#D1D5DB",
          
          "error": "#BA1A1A",
          "on-error": "#FFFFFF",
          "error-container": "#FFDAD6",
          "on-error-container": "#410002"
      },
      "borderRadius": {
          "DEFAULT": "0.25rem",
          "lg": "0.5rem",
          "xl": "0.75rem",
          "full": "9999px"
      },
      "spacing": {
          "gutter": "24px",
          "base": "8px",
          "margin-desktop": "64px",
          "xl": "80px",
          "margin-mobile": "20px",
          "md": "24px",
          "xs": "4px",
          "lg": "48px",
          "sm": "12px"
      },
      "fontFamily": {
          "display-lg": ["Manrope", "sans-serif"],
          "body-md": ["Inter", "sans-serif"],
          "body-lg": ["Inter", "sans-serif"],
          "caption": ["Inter", "sans-serif"],
          "display-lg-mobile": ["Manrope", "sans-serif"],
          "headline-lg": ["Manrope", "sans-serif"],
          "headline-md": ["Manrope", "sans-serif"],
          "label-md": ["Inter", "sans-serif"]
      },
      "fontSize": {
          "display-lg": ["64px", { "lineHeight": "1.1", "letterSpacing": "-0.02em", "fontWeight": "700" }],
          "body-md": ["16px", { "lineHeight": "1.5", "fontWeight": "400" }],
          "body-lg": ["18px", { "lineHeight": "1.6", "fontWeight": "400" }],
          "caption": ["12px", { "lineHeight": "1.4", "fontWeight": "500" }],
          "display-lg-mobile": ["40px", { "lineHeight": "1.2", "letterSpacing": "-0.01em", "fontWeight": "700" }],
          "headline-lg": ["32px", { "lineHeight": "1.3", "letterSpacing": "-0.01em", "fontWeight": "600" }],
          "headline-md": ["24px", { "lineHeight": "1.4", "fontWeight": "600" }],
          "label-md": ["14px", { "lineHeight": "1.2", "letterSpacing": "0.02em", "fontWeight": "600" }]
      }
    }
  },
  plugins: [],
}
