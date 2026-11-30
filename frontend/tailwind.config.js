/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F4F6F8',
        panel: '#FFFFFF',
        ink: '#152238',
        rail: '#102033',
        signal: '#C75B12',
        success: '#176B57',
        muted: '#5C6B7A',
        line: '#D8E0E8',
      },
      fontFamily: {
        sans: ['Aptos', 'Segoe UI Variable', 'Segoe UI', 'system-ui', 'sans-serif'],
        display: ['Bahnschrift', 'Aptos Display', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 1px 2px rgba(21,34,56,.06), 0 12px 32px rgba(21,34,56,.05)',
      },
    },
  },
  plugins: [],
};
