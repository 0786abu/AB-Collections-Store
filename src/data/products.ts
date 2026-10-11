import catalog from './products.json';
import type { Product } from '@/types';
export const products: Product[] = catalog.map((p) => {
  if (p.images.length !== 5) throw new Error(`Product ${p.id} must have five gallery images.`);
  return {
    ...p,
    category: p.category as Product['category'],
    condition: p.condition as Product['condition'],
    images: [p.images[0], p.images[1], p.images[2], p.images[3], p.images[4]],
    specs: Object.fromEntries(
      Object.entries(p.specs).filter(([, value]) => typeof value === 'string'),
    ),
  };
});
export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
export const getProductById = (id: string) => products.find((p) => p.id === id);
