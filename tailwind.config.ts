export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          pink: '#fde7dc',
          'pink-hover': '#fbd6c9',
          dark: '#1a1a1a',
          gray: '#6b6b6b',
          'light-gray': '#f5f5f5',
          border: '#eaeaea',
          success: '#10b981',
          error: '#ef4444',
        },
      },
      borderRadius: {
        lg: '16px',
        md: '10px',
        sm: '8px',
      },
      spacing: {
        'section': '96px',
        'hero': '120px',
      },
    },
  },
  plugins: [],
}