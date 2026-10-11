import type { Category } from '@/types';
export const categories: { name: Category; image: string; slug: string; productId: string }[] = [
  { name: 'Chargers', image: '/images/products/p005/1.webp', slug: 'chargers', productId: 'p005' },
  { name: 'Cables', image: '/images/products/p002/1.webp', slug: 'cables', productId: 'p002' },
  {
    name: 'Power banks',
    image: '/images/products/p004/1.webp',
    slug: 'power-banks',
    productId: 'p004',
  },
  { name: 'Audio', image: '/images/editorial/audio.webp', slug: 'audio', productId: 'p036' },
  { name: 'Cases', image: '/images/products/p006/1.webp', slug: 'cases', productId: 'p006' },
  {
    name: 'Screen protection',
    image: '/images/editorial/screen.webp',
    slug: 'screen-protection',
    productId: 'p049',
  },
];
