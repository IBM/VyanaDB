/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        /* Theme-aware neutrals — driven by CSS variables so the same
           utility classes (bg-ink, text-mist, border-line, ...) adapt
           automatically when the `.light` class is toggled on <html>. */
        ink:     'rgb(var(--c-ink) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        surface2:'rgb(var(--c-surface2) / <alpha-value>)',
        line:    'rgb(var(--c-line) / <alpha-value>)',
        mist:    'rgb(var(--c-mist) / <alpha-value>)',
        slate: {
          DEFAULT: 'rgb(var(--c-slate) / <alpha-value>)',
          dark:    'rgb(var(--c-slate-dark) / <alpha-value>)',
        },
        /* Brand accents — a refined, professional blue with a warm
           amber and a neutral slate-blue secondary. Consistent across
           both themes for brand recognition. */
        pulse: { DEFAULT:'#3ECF8E', dim:'#22976A', bright:'#86EFAC' },
        ember: { DEFAULT:'#D97706', dim:'#B45309' },
        royal: { DEFAULT:'#64748B', dim:'#475569' },
      },
      fontFamily: {
        display: ['"IBM Plex Sans"', 'sans-serif'],
        body:    ['"IBM Plex Sans"', 'sans-serif'],
        mono:    ['"IBM Plex Mono"', 'monospace'],
      },
      transitionDuration: {
        '250': '250ms',
        '400': '400ms',
      },
      keyframes: {
        breathe: {
          '0%,100%': { transform: 'scale(1)', opacity: '0.9' },
          '50%':     { transform: 'scale(1.04)', opacity: '1' },
        },
        blink: {
          '0%,49%':   { opacity: '1' },
          '50%,100%': { opacity: '0' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        'fade-in-up': {
          '0%':   { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-left': {
          '0%':   { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%':     { transform: 'translateY(-8px)' },
        },
        glow: {
          '0%,100%': { boxShadow: '0 0 20px rgba(79,182,214,0.3)' },
          '50%':     { boxShadow: '0 0 40px rgba(79,182,214,0.6)' },
        },
        'pulse-ring': {
          '0%':   { transform: 'scale(0.8)', opacity: '1' },
          '100%': { transform: 'scale(2)', opacity: '0' },
        },
      },
      animation: {
        breathe:       'breathe 4.2s ease-in-out infinite',
        blink:         'blink 1s step-start infinite',
        shimmer:       'shimmer 2.5s linear infinite',
        'fade-in-up':  'fade-in-up 0.6s ease-out forwards',
        'slide-in-left':'slide-in-left 0.5s ease-out forwards',
        float:         'float 4s ease-in-out infinite',
        glow:          'glow 2.5s ease-in-out infinite',
        'pulse-ring':  'pulse-ring 1.5s ease-out infinite',
      },
    },
  },
  plugins: [],
};
