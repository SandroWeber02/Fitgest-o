import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Type checking runs explicitly in the build script. This avoids a Next 16.3
  // CLI parsing regression while keeping the production build type-safe.
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    cpus: 1,
  },
};

export default nextConfig;
