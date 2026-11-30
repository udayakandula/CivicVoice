/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f8',
          100: '#d9e2ec',
          200: '#bcccdc',
          300: '#9fb3c8',
          400: '#829ab1',
          500: '#627d98',
          600: '#486581',
          700: '#334e68',
          800: '#243b53',
          900: '#0f2942',
          950: '#091929',
        },
        civic: {
          teal: '#0d9488',
          tealDark: '#0f766e',
          tealLight: '#ccfbf1',
          emerald: '#059669',
          surface: '#f8fafc',
          border: '#cbd5e1',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Telugu', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(15, 41, 66, 0.08), 0 1px 4px -1px rgba(15, 41, 66, 0.04)',
        focus: '0 0 0 3px rgba(13, 148, 136, 0.45)',
      },
    },
  },
  plugins: [],
};
