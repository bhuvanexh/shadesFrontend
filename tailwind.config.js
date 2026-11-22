/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Delhi noir (spec §15). Colours resolve to CSS variables written per lighting by
      // theme/useTimeTheme.js from theme/noir.js, so every page follows the theme without
      // per-file changes. RGB triplets keep opacity modifiers (e.g. bg-slate-800/20) working.
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
        display: ['Rajdhani', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        surface: 'rgb(var(--tw-surface) / <alpha-value>)',
        periwinkle: {
          50: 'rgb(var(--tw-accent-soft) / <alpha-value>)',
          100: 'rgb(var(--tw-accent-soft) / <alpha-value>)',
          200: 'rgb(var(--tw-accent-soft) / <alpha-value>)',
          300: 'rgb(var(--tw-accent) / <alpha-value>)',
          400: 'rgb(var(--tw-accent) / <alpha-value>)',
          500: 'rgb(var(--tw-accent) / <alpha-value>)',
          600: 'rgb(var(--tw-accent-text) / <alpha-value>)',
          700: 'rgb(var(--tw-accent-text) / <alpha-value>)',
        },
        coral: {
          100: 'rgb(var(--tw-accent-soft) / <alpha-value>)',
          200: 'rgb(var(--tw-accent-soft) / <alpha-value>)',
          300: 'rgb(var(--tw-accent-text) / <alpha-value>)',
          400: 'rgb(var(--tw-accent) / <alpha-value>)',
          500: 'rgb(var(--tw-accent) / <alpha-value>)',
        },
        sage: {
          100: 'rgb(var(--tw-cream-100) / <alpha-value>)',
          200: 'rgb(var(--tw-cream-200) / <alpha-value>)',
          300: '#7fd6a2',
          400: '#5cc58a',
          500: '#45b077',
        },
        cream: {
          50: 'rgb(var(--tw-cream-50) / <alpha-value>)',
          100: 'rgb(var(--tw-cream-100) / <alpha-value>)',
          200: 'rgb(var(--tw-cream-200) / <alpha-value>)',
        },
        slate: {
          400: 'rgb(var(--tw-slate-400) / <alpha-value>)',
          500: 'rgb(var(--tw-slate-500) / <alpha-value>)',
          600: 'rgb(var(--tw-slate-600) / <alpha-value>)',
          700: 'rgb(var(--tw-slate-700) / <alpha-value>)',
          800: 'rgb(var(--tw-slate-800) / <alpha-value>)',
        },
        error: '#ff6b6b',
        warning: '#ffb547',
        success: '#5cc58a',
      },
      borderRadius: {
        soft: '20px',
        'soft-sm': '14px',
        'soft-xs': '10px',
        pill: '9999px',
      },
      boxShadow: {
        soft: '0 4px 20px rgba(0, 0, 0, 0.35)',
        'soft-md': '0 8px 32px rgba(0, 0, 0, 0.4)',
        'soft-lg': '0 16px 48px rgba(0, 0, 0, 0.5)',
        coral: '0 4px 16px rgba(255, 79, 150, 0.25)',
      },
      backdropBlur: {
        soft: '12px',
      },
      animation: {
        'paper-drift': 'paperDrift 6s ease-in-out infinite',
        'soft-pulse': 'softPulse 2s ease-in-out infinite',
        'label-fade': 'labelFade 0.4s ease-out',
      },
      keyframes: {
        paperDrift: {
          '0%, 100%': { transform: 'translateY(0) rotate(-2deg)' },
          '50%': { transform: 'translateY(-8px) rotate(2deg)' },
        },
        softPulse: {
          '0%, 100%': { opacity: 0.6, transform: 'scale(1)' },
          '50%': { opacity: 1, transform: 'scale(1.05)' },
        },
        labelFade: {
          '0%': { opacity: 0, transform: 'translateY(4px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
