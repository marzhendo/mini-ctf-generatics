import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        slatebg: {
          base: '#111827',
          surface: '#161E2D',
          card: '#1D273B',
          elevated: '#24314A',
        },
        brand: {
          lime: '#A3EA2A',
          'lime-lip': '#76B314',
          teal: '#0BC2CF',
          'teal-lip': '#088F99',
          amber: '#F59E0B',
          'amber-lip': '#B45309',
          coral: '#EF4444',
          'coral-lip': '#B91C1C',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      animation: {
        'pulse-fast': 'pulse 1.2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'cursor-blink': 'cursorBlink 1s infinite',
      },
      keyframes: {
        cursorBlink: {
          '0%, 49%': { opacity: '1' },
          '50%, 100%': { opacity: '0' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
