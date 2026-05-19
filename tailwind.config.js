/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'Inter', 'sans-serif'],
      },
      colors: {
        periwinkle: {
          50:  '#F4F5FF',
          100: '#E8EAFF',
          200: '#CFD3FE',
          300: '#B0B6F9',
          400: '#959CD5',
          500: '#7B83C5',
          600: '#6169AE',
          700: '#4A5290',
        },
        sage: {
          100: '#E7F0EA',
          200: '#C9DDD0',
          300: '#A8D5BA',
          400: '#88BC9C',
          500: '#6BA381',
        },
        coral: {
          100: '#FEEDE8',
          200: '#FCD3C6',
          300: '#FAB4A1',
          400: '#FF8B73',
          500: '#E66E55',
        },
        cream: {
          50:  '#FAF8F3',
          100: '#F4EFE6',
          200: '#EAE1CF',
        },
        slate: {
          400: '#8F96A8',
          600: '#515A75',
          800: '#2C3344',
        },
        error:   '#E5524A',
        warning: '#E8A857',
        success: '#7BA88A',
      },
      borderRadius: {
        soft: '20px',
        'soft-sm': '14px',
        'soft-xs': '10px',
        pill: '9999px',
      },
      boxShadow: {
        soft:      '0 4px 20px rgba(149, 156, 213, 0.08)',
        'soft-md': '0 8px 32px rgba(149, 156, 213, 0.12)',
        'soft-lg': '0 16px 48px rgba(149, 156, 213, 0.16)',
        coral:     '0 4px 16px rgba(255, 139, 115, 0.25)',
      },
      backdropBlur: {
        soft: '12px',
      },
      animation: {
        'paper-drift': 'paperDrift 6s ease-in-out infinite',
        'soft-pulse':  'softPulse 2s ease-in-out infinite',
        'label-fade':  'labelFade 0.4s ease-out',
      },
      keyframes: {
        paperDrift: {
          '0%, 100%': { transform: 'translateY(0) rotate(-2deg)' },
          '50%':      { transform: 'translateY(-8px) rotate(2deg)' },
        },
        softPulse: {
          '0%, 100%': { opacity: 0.6, transform: 'scale(1)' },
          '50%':      { opacity: 1,   transform: 'scale(1.05)' },
        },
        labelFade: {
          '0%':   { opacity: 0, transform: 'translateY(4px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
