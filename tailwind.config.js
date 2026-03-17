/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        outfit:  ["Outfit",              "sans-serif"],
        jakarta: ['"Plus Jakarta Sans"', "sans-serif"],
      },
      colors: {
        bg:      "#eef1f8",
        surface: "#f8f9fc",
        card:    "#ffffff",
        border:  "#d6ddf0",
        accent:  "#3b5bdb",
        accent2: "#e0516b",
        muted:   "#8993b3",
      },
    },
  },
  plugins: [],
};
