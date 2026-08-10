/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          yellow: '#fbbf24',
          dark: '#050505',
          card: '#111111',
          accent: '#0ea5e9',
        },
      },
    },
  },
  plugins: [],
};
