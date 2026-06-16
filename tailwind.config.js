/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        forest: {
          DEFAULT: '#1a2f23',
          light: '#2a4a3a',
          dark: '#0f1d16',
        },
        gold: {
          DEFAULT: '#c8a45c',
          light: '#d4b878',
          dark: '#a8843e',
        },
        amber: '#d4873f',
        emerald: '#2d9d5e',
        indigo: '#4a6fa5',
      },
      fontFamily: {
        serif: ['Noto Serif SC', 'serif'],
        sans: ['Noto Sans SC', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
