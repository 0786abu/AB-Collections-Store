import type { Address, Order, OrderStatus, Product } from "@/types";

export type Publication = "Published" | "Draft" | "Archived";
export type PaymentStatus =
  "Unpaid" | "Awaiting collection" | "Awaiting verification" | "Paid";
export type AdminProduct = Product & {
  sku: string;
  publication: Publication;
  createdAt: string;
  lowStock: number;
};
export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  image: string;
  active: boolean;
};
export type AdminBrand = { id: string; name: string; active: boolean };
export type PartnerPair = {
  productId: string;
  partnerId: string;
  enabled: boolean;
};
export type RelatedSelection = {
  productId: string;
  productIds: string[];
  fallback: boolean;
};
export type BundleTier = { count: number; percent: number };
export type CuratedPackage = {
  id: string;
  name: string;
  description: string;
  image: string;
  productIds: string[];
  published: boolean;
};
export type AdminCoupon = {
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
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  joinedAt: string;
  active: boolean;
  addresses: Address[];
};
export type AdminReview = {
  id: string;
  productId: string;
  customerId: string;
  orderId: string;
  rating: number;
  title: string;
  message: string;
  date: string;
  status: "Pending" | "Published" | "Rejected";
  reply: string;
};
export type StockAdjustment = {
  id: string;
  productId: string;
  delta: number;
  reason: string;
  note: string;
  date: string;
  by: string;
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
  attributes: string[];
  partners: PartnerPair[];
  related: RelatedSelection[];
  packages: CuratedPackage[];
  tiers: BundleTier[];
  coupons: AdminCoupon[];
  orders: AdminOrder[];
  customers: AdminCustomer[];
  reviews: AdminReview[];
  adjustments: StockAdjustment[];
  delivery: DeliveryOption[];
  paymentMethods: { cod: boolean; bank: boolean };
  profile: AdminProfile;
  hydrated: boolean;
  pending: Record<string, boolean>;
  error: string | null;
};
export const ORDER_STEPS: OrderStatus[] = [
  "Order placed",
  "Confirmed",
  "Packed",
  "In transit",
  "Delivered",
];
