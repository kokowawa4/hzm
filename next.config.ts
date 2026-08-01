import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // AVIF first — these plates are large, flat and dark, which is exactly the
    // kind of content AVIF compresses best.
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 828, 1080, 1280, 1620, 1920, 2400],
  },
};

export default nextConfig;
