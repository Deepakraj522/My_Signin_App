import type { NextConfig } from "next";

// Use different build directories for different ports to allow multiple instances
const port = process.env.PORT || '3000';
const distDir = port === '3001' ? '.next-3001' : '.next';

// Get allowed origins from environment or use defaults for development
const devOrigins: string[] = [];
if (process.env.NEXT_PUBLIC_FRONTEND_URL) {
  devOrigins.push(process.env.NEXT_PUBLIC_FRONTEND_URL);
}
if (process.env.NEXT_PUBLIC_FRONTEND_URL_2) {
  devOrigins.push(process.env.NEXT_PUBLIC_FRONTEND_URL_2);
}
// Fallback to local dev URLs if no env vars set
if (devOrigins.length === 0) {
  devOrigins.push('http://deepak-1.com:3000', 'http://deepak-2.com:3001');
}

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: false, // Disabled to prevent double-rendering issues
  distDir: distDir, // Separate build directories for each port
  // Allow cross-origin requests from custom domains during development
  allowedDevOrigins: devOrigins,
  // Output as standalone for production deployment
  output: 'standalone',
};

export default nextConfig;
