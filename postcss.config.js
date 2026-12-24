module.exports = {
  plugins: {
    "@tailwindcss/postcss": {},
    // After Tailwind, on what it emits: physical left and right become logical, so `dir="rtl"` pages
    // mirror (postcss-logical-rtl.cjs). An absolute path, because Turbopack requires a plugin from its
    // own chunk, where a relative one would not resolve.
    [require.resolve("./postcss-logical-rtl.cjs")]: {}
  }
};
