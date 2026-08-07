/** @type {import('tailwindcss').Config} */
export default {
  // Landing page nadal korzysta z Tailwind CDN — kompilujemy tylko podstronę z grą.
  content: ['./gra.html', './game/**/*.{ts,tsx}'],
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
