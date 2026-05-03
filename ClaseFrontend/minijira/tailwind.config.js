/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./node_modules/@tremor/react/dist/**/*.{js,mjs}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          // ── Surface Hierarchy — "Lucid Efficiency" tiering ───────────────
          'surface':                    '#f9f9fb',
          'surface-dim':                '#d3dae2',
          'surface-bright':             '#f9f9fb',
          'surface-container-lowest':   '#ffffff',
          'surface-container-low':      '#f2f4f6',
          'surface-container':          '#eaedf0',
          'surface-container-high':     '#e4e9ee',
          'surface-container-highest':  '#dde3e9',
          'on-surface':                 '#0c0e10',
          'on-surface-variant':         '#4a5568',
          'inverse-surface':            '#0c0e10',
          'inverse-on-surface':         '#f9f9fb',
          'outline':                    '#8a9299',
          'outline-variant':            '#acb3b8',
          // ── Primary — Blue (Digital Curator accent) ───────────────────────
          'primary':                    '#005bbf',
          'primary-dim':                '#0050a8',
          'on-primary':                 '#ffffff',
          'primary-container':          '#d7e2ff',
          'on-primary-container':       '#001a41',
          'on-primary-fixed':           '#003d84',
          'inverse-primary':            '#a8c8ff',
          // ── Secondary ─────────────────────────────────────────────────────
          'secondary':                  '#5c6470',
          'on-secondary':               '#ffffff',
          'secondary-container':        '#dde3ea',
          'on-secondary-container':     '#191c24',
          'on-secondary-fixed':         '#191c24',
          'secondary-fixed':            '#dde3ea',
          'secondary-fixed-dim':        '#c2c9d0',
          'on-secondary-fixed-variant': '#454c55',
          // ── Tertiary — vibrant green for "Listo" ──────────────────────────
          'tertiary':                   '#006b45',
          'on-tertiary':                '#ffffff',
          'tertiary-container':         '#69f6b8',
          'on-tertiary-container':      '#00452d',
          'on-tertiary-fixed':          '#00452d',
          // ── Error ─────────────────────────────────────────────────────────
          'error':                      '#ba1a1a',
          'on-error':                   '#ffffff',
          'error-container':            '#fe8983',
          'on-error-container':         '#752121',
          // ── Background ────────────────────────────────────────────────────
          'background':                 '#f9f9fb',
          'on-background':              '#0c0e10',
          'surface-variant':            '#dde3e9',
          'surface-tint':               '#005bbf',
        },
      },
      boxShadow: {
        // "Air Shadow" — felt, not seen (opacity 4%)
        'air':          '0px 12px 32px rgba(12, 14, 16, 0.04)',
        // Ghost border fallback for accessibility (outline-variant @15%)
        'ghost-border': 'inset 0 0 0 1px rgba(172, 179, 184, 0.15)',
        // Card soft lift
        'elevation-2':  '0px 2px 8px rgba(12, 14, 16, 0.06)',
        // Modals, dropdowns
        'elevation-3':  '0px 12px 32px rgba(12, 14, 16, 0.10)',
      },
    },
  },
  plugins: [],
}
