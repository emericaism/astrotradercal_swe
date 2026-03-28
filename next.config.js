/** @type {import('next').NextConfig} */
const nextConfig = {
  // swisseph is a native module — tell Next.js not to bundle it client-side
  experimental: {
    serverComponentsExternalPackages: ['swisseph-v2'],
  },
};

module.exports = nextConfig;
