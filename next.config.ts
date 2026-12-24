import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  distDir:
    process.env.ORDER_TEST === 'true'
      ? '.next-orders-test'
      : process.env.PRODUCT_TEST_TURBOPACK === 'true'
        ? '.next-products-test'
        : '.next',
  poweredByHeader: false,
  serverExternalPackages: [
    'mongoose',
    'stripe',
    'bcrypt',
    'bullmq',
    'ioredis',
    'nodemailer',
    'sharp',
    'cloudinary',
  ],
  images: {
    formats: ['image/webp'],
    qualities: [75, 90, 95],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/*/image/upload/**',
        search: '',
      },
    ],
  },
};
export default nextConfig;
