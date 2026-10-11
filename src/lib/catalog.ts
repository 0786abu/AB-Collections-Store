import type { CatalogFilters, Product, SortOrder } from '@/types';
import { isSale } from './pricing';
export const DEFAULT_FILTERS: CatalogFilters = {
  category: 'All',
  brand: 'All',
  connector: 'All',
  condition: 'All',
  deals: false,
  query: '',
  maxPrice: 100000,
};
export function filterProducts(products: Product[], filters: CatalogFilters, sort: SortOrder) {
  const q = filters.query.toLowerCase().trim();
  const result = products.filter(
    (p) =>
      (filters.category === 'All' || p.category === filters.category) &&
      (filters.brand === 'All' || p.brand === filters.brand) &&
      (filters.condition === 'All' || p.condition === filters.condition) &&
      (filters.connector === 'All' || p.tags.some((t) => t.includes(filters.connector))) &&
      (!filters.deals || isSale(p)) &&
      p.price <= filters.maxPrice &&
      (!q || `${p.name} ${p.brand} ${p.category} ${p.tags.join(' ')}`.toLowerCase().includes(q)),
  );
  return result.sort((a, b) =>
    sort === 'price-asc'
      ? a.price - b.price
      : sort === 'price-desc'
        ? b.price - a.price
        : sort === 'name'
          ? a.name.localeCompare(b.name)
          : sort === 'newest'
            ? Number(b.newArrival) - Number(a.newArrival)
            : 0,
  );
}
