/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./context/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        powerBg: "#0B1220",
        powerCard: "#121B2E",
        powerPrimary: "#2DD4BF",
        powerGold: "#F5A524",
        powerSuccess: "#22C55E",
        powerDanger: "#EF4444"
      },
      boxShadow: {
        glow: "0 20px 40px rgba(0,0,0,0.2)"
      }
    }
  },
  plugins: []
};
