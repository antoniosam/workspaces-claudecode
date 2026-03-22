/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Paleta amber/warm del template
        primary: '#D97706', // Amber/Orange accent
        'primary-container': '#FFF4E0', // Warm amber background
        'on-primary': '#FFFFFF',
        'on-primary-container': '#451A03', // Deep amber text
        surface: '#FFF4E0',
        'on-surface': '#451A03',
        'surface-container-low': '#FAF3E0',
        'surface-container': '#FEF3C7', // Amber-100
        'surface-container-high': '#FDE68A', // Amber-200
        'surface-container-focused': '#F2E5C0', // Barra título con foco (20% más oscuro)
        'on-surface-variant': '#92400E',
        background: '#FFF4E0',
        'background-light': '#FFFCF5', // Background 20% más hacia el blanco
        outline: '#F59E0B',
        'terminal-bg': '#1C1917', // Stone-900 (Warm dark)

        // Colores del sidebar (manteniendo compatibilidad)
        sidebar: {
          bg: '#FAF3E0',
          hover: '#FFF4E0',
          active: '#FEF3C7',
          'active-with-terminal': '#E8DCBE', // 10% más oscuro cuando tiene terminales
        },
        terminal: {
          bg: '#1C1917',
          text: '#FDE68A',
        }
      },
      fontFamily: {
        headline: ['Inter', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        label: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'Consolas', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        lg: '0.5rem',
        xl: '0.75rem',
        full: '9999px',
      },
    },
  },
  plugins: [],
}
