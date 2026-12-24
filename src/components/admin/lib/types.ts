import type { Address, Order, OrderStatus, Product } from '@/types';

export type Publication = 'Published' | 'Draft' | 'Archived';
export type PaymentStatus = 'Unpaid' | 'Awaiting collection' | 'Awaiting verification' | 'Paid';
export type AdminProduct = Product & {
  sku: string;
  version?: number;
  partnerProduct?: string | null;
  partnerEnabled?: boolean;
  publication: Publication;
  createdAt: string;
  lowStock: number;
};
export type AdminCategory = {
  version?: number;
  id: string;
  name: string;
  slug: string;
  image: string;
  active: boolean;
};
export type CatalogType = 'category' | 'brand' | 'attribute';
export type AdminCatalogItem = {
  id: string;
  name: string;
  slug: string;
  type: CatalogType;
  image?: string;
  active: boolean;
  version?: number;
};
export type AdminBrand = {
  id: string;
  name: string;
  active: boolean;
  slug?: string;
  version?: number;
};
export type PartnerPair = {
  productId: string;
  partnerId: string;
  enabled: boolean;
};
export type AdminCoupon = {
  version?: number;
  id: string;
  code: string;
  percent: number;
  minimumEligible: number;
  expiresAt: string;
  active: boolean;
  usageLimit: number;
  perCustomer: number;
  used: number;
};
export type AdminOrder = Order & {
  customerId: string;
  paymentStatus: PaymentStatus;
  courier: string;
  deliveryMethod: string;
  note: string;
  transferReference: string;
  bundleDetails: Record<
    string,
    { subtotal: number; savings: number; percent: number; total: number }
  >;
};
export type AdminCustomer = {
  avatar?: string;
  version?: number;
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  joinedAt: string;
  active: boolean;
  addresses: Address[];
};
export type AdminCustomerDetail = {
  customer: AdminCustomer;
  orders: AdminOrder[];
  summary: { totalOrders: number; orderValue: number };
  page: number;
  pages: number;
};
export type StockAdjustment = {
  id: string;
  productId: string;
  productName: string;
  beforeStock: number;
  afterStock: number;
  delta: number;
  reason: string;
  note: string;
  date: string;
  by: string;
};
export type StockAdjustmentPage = {
  adjustments: StockAdjustment[];
  total: number;
  page: number;
  pages: number;
  productId: string;
};
export type DeliveryOption = {
  id: string;
  name: string;
  price: number;
  enabled: boolean;
  instructions: string;
};
export type AdminProfile = {
  name: string;
  email: string;
  phone: string;
  title: string;
  city: string;
  avatar: string;
  notifications: boolean;
};
export type AdminState = {
  products: AdminProduct[];
  categories: AdminCategory[];
  brands: AdminBrand[];
  attributes: AdminCatalogItem[];
  partners: PartnerPair[];
  coupons: AdminCoupon[];
  orders: AdminOrder[];
  customers: AdminCustomer[];
  customerDetail?: AdminCustomerDetail | null;
  adjustments: StockAdjustment[];
  stockHistory: {
    total: number;
    page: number;
    pages: number;
    productId: string;
    requestId: string | null;
    loading: boolean;
    error: string | null;
  };
  delivery: DeliveryOption[];
  paymentMethods: { cod: boolean; bank: boolean };
  profile: AdminProfile;
  hydrated: boolean;
  pending: Record<string, boolean>;
  error: string | null;
};
export const ORDER_STEPS: OrderStatus[] = [
  'Order placed',
  'Confirmed',
  'Packed',
  'In transit',
  'Delivered',
];
