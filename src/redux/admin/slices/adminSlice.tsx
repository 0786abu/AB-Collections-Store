import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { createAdminSeed } from "@/components/admin/lib/seed";
import type {
  AdminState,
  AdminProduct,
  PartnerPair,
  RelatedSelection,
  CuratedPackage,
  AdminCoupon,
  StockAdjustment,
  AdminOrder,
  AdminReview,
  AdminProfile,
  AdminCategory,
  AdminBrand,
} from "@/components/admin/lib/types";

const adminSlice = createSlice({
  name: "admin",
  initialState: createAdminSeed(),
  reducers: {
    hydrateAdmin: (_state, action: PayloadAction<AdminState>) => ({
      ...action.payload,
      hydrated: true,
      pending: {},
      error: null,
    }),
    setAdminReady: (state) => {
      state.hydrated = true;
    },
    setAdminPending: (
      state,
      action: PayloadAction<{ key: string; value: boolean }>,
    ) => {
      state.pending[action.payload.key] = action.payload.value;
    },
    setAdminError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    upsertAdminProduct: (state, action: PayloadAction<AdminProduct>) => {
      const i = state.products.findIndex((p) => p.id === action.payload.id);
      if (i < 0) state.products.unshift(action.payload);
      else state.products[i] = action.payload;
    },
    setProductPublication: (
      state,
      action: PayloadAction<{
        ids: string[];
        publication: AdminProduct["publication"];
      }>,
    ) => {
      state.products.forEach((p) => {
        if (action.payload.ids.includes(p.id))
          p.publication = action.payload.publication;
      });
    },
    savePartner: (state, action: PayloadAction<PartnerPair>) => {
      state.partners = [
        ...state.partners.filter(
          (p) => p.productId !== action.payload.productId,
        ),
        action.payload,
      ];
    },
    saveRelated: (state, action: PayloadAction<RelatedSelection>) => {
      state.related = [
        ...state.related.filter(
          (p) => p.productId !== action.payload.productId,
        ),
        action.payload,
      ];
    },
    upsertPackage: (state, action: PayloadAction<CuratedPackage>) => {
      const i = state.packages.findIndex((p) => p.id === action.payload.id);
      if (i < 0) state.packages.unshift(action.payload);
      else state.packages[i] = action.payload;
    },
    removePackage: (state, action: PayloadAction<string>) => {
      state.packages = state.packages.filter((p) => p.id !== action.payload);
    },
    setBundleTiers: (state, action: PayloadAction<AdminState["tiers"]>) => {
      state.tiers = action.payload;
    },
    upsertCoupon: (state, action: PayloadAction<AdminCoupon>) => {
      const i = state.coupons.findIndex((p) => p.id === action.payload.id);
      if (i < 0) state.coupons.unshift(action.payload);
      else state.coupons[i] = action.payload;
    },
    removeCoupon: (state, action: PayloadAction<string>) => {
      state.coupons = state.coupons.filter((c) => c.id !== action.payload);
    },
    addStockAdjustment: (state, action: PayloadAction<StockAdjustment>) => {
      const p = state.products.find((p) => p.id === action.payload.productId);
      if (p) p.stock += action.payload.delta;
      state.adjustments.unshift(action.payload);
    },
    replaceAdminOrder: (state, action: PayloadAction<AdminOrder>) => {
      const i = state.orders.findIndex((o) => o.id === action.payload.id);
      if (i >= 0) state.orders[i] = action.payload;
    },
    decrementDeliveredStock: (
      state,
      action: PayloadAction<Record<string, number>>,
    ) => {
      state.products.forEach((p) => {
        p.stock = Math.max(0, p.stock - (action.payload[p.id] ?? 0));
      });
    },
    setCustomerActive: (
      state,
      action: PayloadAction<{ id: string; active: boolean }>,
    ) => {
      const customer = state.customers.find((c) => c.id === action.payload.id);
      if (customer) customer.active = action.payload.active;
    },
    replaceAdminReview: (state, action: PayloadAction<AdminReview>) => {
      const i = state.reviews.findIndex((r) => r.id === action.payload.id);
      if (i >= 0) state.reviews[i] = action.payload;
    },
    setDelivery: (
      state,
      action: PayloadAction<{
        delivery: AdminState["delivery"];
        paymentMethods: AdminState["paymentMethods"];
      }>,
    ) => {
      state.delivery = action.payload.delivery;
      state.paymentMethods = action.payload.paymentMethods;
    },
    setAdminProfile: (state, action: PayloadAction<AdminProfile>) => {
      state.profile = action.payload;
    },
    upsertCategory: (state, action: PayloadAction<AdminCategory>) => {
      const i = state.categories.findIndex((c) => c.id === action.payload.id);
      if (i < 0) state.categories.push(action.payload);
      else {
        const oldName = state.categories[i].name;
        state.categories[i] = action.payload;
        state.products.forEach((p) => {
          if (p.category === oldName)
            p.category = action.payload.name as AdminProduct["category"];
        });
      }
    },
    setCategories: (state, action: PayloadAction<AdminCategory[]>) => {
      state.categories = action.payload;
    },
    upsertBrand: (state, action: PayloadAction<AdminBrand>) => {
      const i = state.brands.findIndex((b) => b.id === action.payload.id);
      if (i < 0) state.brands.push(action.payload);
      else {
        const oldName = state.brands[i].name;
        state.brands[i] = action.payload;
        state.products.forEach((p) => {
          if (p.brand === oldName) p.brand = action.payload.name;
        });
      }
    },
    setAttributes: (state, action: PayloadAction<string[]>) => {
      state.attributes = action.payload;
    },
  },
});
export const {
  hydrateAdmin,
  setAdminReady,
  setAdminPending,
  setAdminError,
  upsertAdminProduct,
  setProductPublication,
  savePartner,
  saveRelated,
  upsertPackage,
  removePackage,
  setBundleTiers,
  upsertCoupon,
  removeCoupon,
  addStockAdjustment,
  replaceAdminOrder,
  decrementDeliveredStock,
  setCustomerActive,
  replaceAdminReview,
  setDelivery,
  setAdminProfile,
  upsertCategory,
  setCategories,
  upsertBrand,
  setAttributes,
} = adminSlice.actions;
export default adminSlice.reducer;
