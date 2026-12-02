/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Manrope', 'system-ui', 'sans-serif'] },
      opacity: { 15: '0.15', 55: '0.55', 85: '0.85' },
      colors: {
        ink: '#12202B',
        paper: '#F3F5F4',
        pine: { DEFAULT: '#0E6B5C', dark: '#0A4F44', tint: '#E1F0ED' },
        signal: '#C98A00',
      },
    },
  },
  plugins: [],
};
