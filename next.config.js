/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Allow local images from /public (default).
    // If you ever host the logo on an external URL, add the domain here.
    // e.g. domains: ['i.imgur.com']
    unoptimized: true, // safe for local/Vercel free-tier
  },
};
module.exports = nextConfig;
