export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: { DEFAULT: '#080c0e', light: '#0f1419', lighter: '#1a2027' },
        accent: { DEFAULT: '#10b981', hover: '#34d399' },
        success: '#22c55e',
        warning: '#eab308',
        danger: '#ef4444',
      },
    },
  },
  plugins: [],
};
