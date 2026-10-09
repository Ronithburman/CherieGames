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
        'brand-yellow': '#F6D56A',
        'footer-text': '#2B2B2B',
        ink: '#0E0A1F',
        coral: '#FC4F49',
        pink: '#E395B7',
        yellow: '#FFCB47',
        heart: '#F6D56A',
        bg: '#0B0E10',
        headline: '#EDEDED',
      },
      fontFamily: {
        spicy: ['"Bubblegum Sans"', 'cursive'],
        geo: ['"Geo"', 'sans-serif'],
        mono: ['"Roboto Mono"', 'monospace'],
        rubik: ['"Rubik"', 'system-ui', 'sans-serif'],
        space: ['"Space Grotesk"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
