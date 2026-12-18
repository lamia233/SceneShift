/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#090B10',
        slatecard: '#111722',
        iris: '#8B7CFF',
        aqua: '#48D9D0',
        mist: '#E8E7FF',
        ink: '#F5F5FA',
        muted: '#9399A8',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(139, 124, 255, 0.45)',
        aquaGlow: '0 0 32px -8px rgba(72, 217, 208, 0.4)',
      },
    },
  },
  plugins: [],
};
