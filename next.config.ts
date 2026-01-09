import type { NextConfig } from "next";

// Use different build directories for different ports to allow multiple instances
const port = process.env.PORT || '3000';
const distDir = port === '3001' ? '.next-3001' : '.next';

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: false, // Disabled to prevent double-rendering issues
  distDir: distDir, // Separate build directories for each port
  // Allow cross-origin requests from custom domains during development
  allowedDevOrigins: [
    'http://deepak-1.com:3000',
    'http://deepak-2.com:3001',
  ],
};

export default nextConfig;
