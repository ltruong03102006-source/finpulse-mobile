/**
 * Optional Tailwind v3 preset for target repos still using NativeWind v4 + Tailwind CSS v3.
 * Note: This UI Kit's default stack uses NativeWind v5 + Tailwind CSS v4 (CSS-first via global.css + postcss.config.mjs),
 * which does NOT require tailwind.config.js.
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1.4' }],
      },
      colors: {
        primary: {
          DEFAULT: 'rgb(var(--primary) / <alpha-value>)',
          foreground: 'rgb(var(--primary-foreground) / <alpha-value>)',
        },
        card: 'rgb(var(--card) / <alpha-value>)',
        secondary: {
          DEFAULT: 'rgb(var(--secondary) / <alpha-value>)',
          foreground: 'rgb(var(--secondary-foreground) / <alpha-value>)',
        },
        background: {
          DEFAULT: 'rgb(var(--background) / <alpha-value>)',
          0: 'rgb(var(--bg-0) / <alpha-value>)',
          50: 'rgb(var(--bg-50) / <alpha-value>)',
          100: 'rgb(var(--bg-100) / <alpha-value>)',
        },
        popover: {
          DEFAULT: 'rgb(var(--popover) / <alpha-value>)',
          foreground: 'rgb(var(--popover-foreground) / <alpha-value>)',
        },
        muted: {
          DEFAULT: 'rgb(var(--muted) / <alpha-value>)',
          foreground: 'rgb(var(--muted-foreground) / <alpha-value>)',
        },
        destructive: 'rgb(var(--destructive) / <alpha-value>)',
        foreground: 'rgb(var(--foreground) / <alpha-value>)',
        border: 'rgb(var(--border) / <alpha-value>)',
        input: 'rgb(var(--input) / <alpha-value>)',
        ring: 'rgb(var(--ring) / <alpha-value>)',
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          foreground: 'rgb(var(--accent-foreground) / <alpha-value>)',
        },
        typography: {
          900: 'rgb(var(--typo-900) / <alpha-value>)',
          600: 'rgb(var(--typo-600) / <alpha-value>)',
          400: 'rgb(var(--typo-400) / <alpha-value>)',
        },
        outline: {
          100: 'rgb(var(--outline-100) / <alpha-value>)',
          200: 'rgb(var(--outline-200) / <alpha-value>)',
        },
      },
    },
  },
  plugins: [],
};
