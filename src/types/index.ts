export type Category = string;
export type WishlistProduct = Omit<Product, 'description' | 'source'>;
export type WishlistCategory = 'all' | 'charging' | 'protection' | 'power-banks';
export type WishlistSort = 'recent' | 'price';
export type WishlistPage = {
  products: WishlistProduct[];
  ids: string[];
  total: number;
  totalSaved: number;
  page: number;
  pages: number;
};
export interface Product {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  brand: string;
  category: Category;
  price: number;
  originalPrice?: number;
  images: [string, string, string, string, string];
  description: string;
  tags: string[];
  specs: Record<string, string>;
  condition: 'New' | 'Pre-owned';
  stock: number;
  bundleEligible: boolean;
  newArrival: boolean;
  bestSeller: boolean;
  premium: boolean;
  source?: string;
}
export type OrderProduct = Pick<
  Product,
  'id' | 'name' | 'category' | 'slug' | 'price' | 'originalPrice'
> & { images: string[] };
export interface ProductLine {
  id: string;
  kind: 'product';
  productId: string;
  quantity: number;
}
export interface BundleLine {
  discountPercent?: number;
  id: string;
  kind: 'bundle';
  productIds: string[];
  quantity: number;
  name: string;
}
export type CartLine = ProductLine | BundleLine;
export interface Coupon {
  expiresAt?: string;
  code: string;
  percent: number;
  minimumEligible: number;
  description: string;
}
export interface UserProfile {
  id: string;
  name: string;
  displayName: string;
  email: string;
  phone: string;
  city: string;
  province: string;
  avatar?: string;
}
export interface Address {
  id: string;
  label: 'Home' | 'Work' | 'Other';
  name: string;
  phone: string;
  street: string;
  city: string;
  province: string;
  postcode: string;
  isDefault: boolean;
}
export type OrderStatus =
  'Order placed' | 'Confirmed' | 'Packed' | 'In transit' | 'Delivered' | 'Cancelled';
export interface Order {
  id: string;
  placedAt: string;
  status: OrderStatus;
  lines: CartLine[];
  delivery: number;
  total: number;
  subtotal: number;
  productSavings: number;
  bundleSavings: number;
  couponSavings: number;
  couponCode: string | null;
  couponPercent?: number;
  address: Address;
  payment: 'Cash on delivery' | 'Bank transfer' | 'Stripe';
  version?: number;
  phase?: 'pending' | 'confirmed' | 'cancelled' | 'expired';
  paymentDetails?: {
    status: string;
    amount: number;
    currency: string;
    sessionId?: string;
    intentId?: string;
    paidAt?: string;
  };
  lineProducts?: Record<string, OrderProduct[]>;
  details?: { id: string; couponSavings: number; total: number; couponEligible: boolean }[];
  tracking: string;
  isSample: boolean;
  milestones: { label: OrderStatus; date: string | null }[];
  // Capture the catalog at placement so future price edits cannot change a receipt.
  products: OrderProduct[];
}
export interface CatalogFilters {
  category: string;
  brand: string;
  connector: string;
  condition: string;
  deals: boolean;
  query: string;
  maxPrice: number;
}
export type SortOrder = 'recommended' | 'price-asc' | 'price-desc' | 'newest' | 'name';
