/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // FlexZone identity (Presentation / FitnessAI style)
        'flex-blue': '#0047FF',
        'flex-purple': '#8A2BE2',
        'flex-dark': '#0A0A0A',
        'flex-card': '#161618',
        // Aliases for consistency
        'fz-primary': '#0047FF',
        'fz-bg': '#0A0A0A',
        'fz-surface': '#141414',
        'fz-border': '#1f1f1f',
        'fz-muted': '#a3a3a3',
        'fz-purple': '#8B5CF6',
        'fz-purple-light': '#A78BFA'
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      backgroundImage: {
        'gradient-fz': 'linear-gradient(to right, #0047FF, #8B5CF6)',
        'gradient-hero': 'linear-gradient(to right, #3b82f6, #8B5CF6)'
      }
    }
  },
  plugins: []
};
