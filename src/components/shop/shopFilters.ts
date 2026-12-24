import { DEFAULT_FILTERS } from '@/lib/catalog';
import type { CatalogFilters, SortOrder } from '@/types';

export type ShopFilterOptions = { categories: string[]; brands: string[]; attributes?: string[] };
export type ShopSearchParams = Record<string, string | string[] | undefined>;
export type ShopSelection = {
  filters: CatalogFilters;
  sort: SortOrder;
  collection: string;
  page?: number;
};

function filterSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function readShopFilters(
  segments: string[],
  search: ShopSearchParams,
  options: ShopFilterOptions,
): ShopSelection | null {
  if (segments.length > 2) return null;

  const { categories, brands } = options;
  let category = typeof search.category === 'string' ? search.category : 'All';
  let brand = typeof search.brand === 'string' ? search.brand : 'All';

  if (segments.length === 2) {
    category = segments[0];
    brand = segments[1];
  } else if (segments.length === 1) {
    const isCategory = categories.some((name) => filterSlug(name) === filterSlug(segments[0]));
    if (isCategory) category = segments[0];
    else brand = segments[0];
  }

  const selectedCategory =
    category === 'All'
      ? 'All'
      : categories.find((name) => filterSlug(name) === filterSlug(category));
  const selectedBrand =
    brand === 'All' ? 'All' : brands.find((name) => filterSlug(name) === filterSlug(brand));
  if (!selectedCategory || !selectedBrand) return null;

  const connector = typeof search.connector === 'string' ? search.connector : 'All';
  const condition = typeof search.condition === 'string' ? search.condition : 'All';
  const maxPrice =
    typeof search.maxPrice === 'string' ? Number(search.maxPrice) : DEFAULT_FILTERS.maxPrice;
  const sort = typeof search.sort === 'string' ? search.sort : 'recommended';
  const collection = typeof search.collection === 'string' ? search.collection : '';

  return {
    filters: {
      ...DEFAULT_FILTERS,
      category: selectedCategory,
      brand: selectedBrand,
      connector: ['All', ...(options.attributes ?? ['USB-C', 'USB-A', 'Lightning'])].includes(
        connector,
      )
        ? connector
        : 'All',
      condition: ['All', 'New', 'Pre-owned'].includes(condition) ? condition : 'All',
      maxPrice: Number.isFinite(maxPrice) && maxPrice >= 0 ? maxPrice : DEFAULT_FILTERS.maxPrice,
      deals: search.deals === 'true',
      query: typeof search.query === 'string' ? search.query.trim().slice(0, 150) : '',
    },
    sort: ['recommended', 'price-asc', 'price-desc', 'newest', 'name'].includes(sort)
      ? (sort as SortOrder)
      : 'recommended',
    collection: ['new', 'best', 'premium'].includes(collection) ? collection : '',
  };
}

export function buildShopUrl({ filters, sort, collection, page = 1 }: ShopSelection) {
  let pathname = '/shop';
  if (filters.category !== 'All') pathname += `/${filterSlug(filters.category)}`;
  if (filters.brand !== 'All') pathname += `/${filterSlug(filters.brand)}`;

  const search = new URLSearchParams();
  if (filters.connector !== 'All') search.set('connector', filters.connector);
  if (filters.condition !== 'All') search.set('condition', filters.condition);
  if (filters.maxPrice !== DEFAULT_FILTERS.maxPrice)
    search.set('maxPrice', String(filters.maxPrice));
  if (filters.deals) search.set('deals', 'true');
  if (filters.query) search.set('query', filters.query);
  if (collection) search.set('collection', collection);
  if (page > 1) search.set('page', String(page));
  if (sort !== 'recommended') search.set('sort', sort);

  return search.size ? `${pathname}?${search}` : pathname;
}
