/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      colors: {
        ink: { 50: '#f7f7f8', 100: '#eeeef0', 200: '#e2e2e6', 300: '#c9c9d0', 400: '#9b9ba6', 500: '#6e6e7a', 600: '#52525c', 700: '#3d3d45', 800: '#26262c', 900: '#17171b' },
        accent: { 50: '#eef2ff', 100: '#e0e7ff', 500: '#5b5bd6', 600: '#4a4ac4', 700: '#3c3ca8' },
      },
      boxShadow: { panel: '0 1px 2px rgba(16,16,20,0.04), 0 1px 1px rgba(16,16,20,0.03)' },
    },
  },
  plugins: [],
};
