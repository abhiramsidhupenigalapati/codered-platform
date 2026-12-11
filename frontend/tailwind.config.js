/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: '#09090F',
        sidebar: '#11111B',
        card: '#171722',
        primary: '#8B5CF6',
        secondary: '#A855F7',
        accent: '#F59E0B',
        success: '#22C55E',
        danger: '#EF4444',
        textMain: '#F8FAFC',
        textSecondary: '#A1A1AA',
      },
    },
  },
  plugins: [],
}
