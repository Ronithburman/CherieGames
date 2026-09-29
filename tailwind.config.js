/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: '#EFE7DB',
        blackbar: '#191919',
        'brand-red': '#B20900',
        'brand-pink': '#CF005A',
        'brand-blue': '#38BDF8',
        'footer-text': '#2B2B2B',
      },
      fontFamily: {
        spicy: ['"Bubblegum Sans"', 'cursive'],
        geo: ['"Geo"', 'sans-serif'],
        mono: ['"Roboto Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
