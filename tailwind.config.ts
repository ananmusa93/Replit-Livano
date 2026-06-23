import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: '1rem', sm: '1.5rem', lg: '2rem' },
      screens: { '2xl': '1320px' },
    },
    extend: {
      colors: {
        // Sand / cream backgrounds
        sand: {
          DEFAULT: '#F7F2EC',
          50: '#FBF8F4',
          100: '#F7F2EC',
          200: '#EFE7DC',
          300: '#E7DFD4',
          400: '#D9CDBC',
        },
        // Charcoal ink (footer, text)
        ink: {
          DEFAULT: '#1A1815',
          light: '#3A352F',
          muted: '#6B635A',
        },
        // Terracotta / clay accent (CTAs, sale badges, logo)
        clay: {
          DEFAULT: '#DD7B3B',
          dark: '#C76A2E',
          light: '#E89A63',
        },
      },
      fontFamily: {
        sans: ['var(--font-heebo)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-frank)', 'Georgia', 'serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      maxWidth: {
        '8xl': '90rem',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        marquee: 'marquee var(--marquee-duration, 30s) linear infinite',
        'fade-up': 'fade-up 0.5s ease-out both',
      },
    },
  },
  plugins: [],
};

export default config;
