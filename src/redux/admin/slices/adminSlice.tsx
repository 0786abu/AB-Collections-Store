import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { createAdminSeed } from '@/components/admin/lib/seed';
import type {
  AdminState,
  AdminCatalogItem,
  AdminProduct,
  PartnerPair,
  AdminCoupon,
  StockAdjustment,
  StockAdjustmentPage,
  AdminOrder,
  AdminProfile,
  AdminCategory,
  AdminBrand,
} from '@/components/admin/lib/types';

const adminSlice = createSlice({
  name: 'admin',
  initialState: createAdminSeed(),
  reducers: {
    hydrateAdmin: (_state, action: PayloadAction<AdminState>) => {
      const data = { ...action.payload };
      for (const key of ['related', 'packages', 'tiers', 'reviews'])
        Reflect.deleteProperty(data, key);
      data.adjustments = [];
      data.stockHistory = {
        total: 0,
        page: 1,
        pages: 1,
        productId: '',
        requestId: null,
        loading: false,
        error: null,
      };
      return { ...data, hydrated: true, pending: {}, error: null };
    },
    setAdminReady: (state) => {
      state.hydrated = true;
    },
    setAdminPending: (state, action: PayloadAction<{ key: string; value: boolean }>) => {
      state.pending[action.payload.key] = action.payload.value;
    },
    setAdminError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setAdminProducts: (state, action: PayloadAction<AdminProduct[]>) => {
      state.products = action.payload;
      state.partners = action.payload
        .filter((product) => product.partnerProduct)
        .map((product) => ({
          productId: product.id,
          partnerId: product.partnerProduct!,
          enabled: product.partnerEnabled ?? false,
        }));
    },
    removeAdminProduct: (state, action: PayloadAction<string>) => {
      state.products = state.products.filter((product) => product.id !== action.payload);
      state.partners = state.partners.filter(
        (pair) => pair.productId !== action.payload && pair.partnerId !== action.payload,
      );
    },
    upsertAdminProduct: (state, action: PayloadAction<AdminProduct>) => {
      const i = state.products.findIndex((p) => p.id === action.payload.id);
      if (i < 0) state.products.unshift(action.payload);
      else state.products[i] = action.payload;
      state.partners = state.partners.filter((pair) => pair.productId !== action.payload.id);
      if (action.payload.partnerProduct)
        state.partners.push({
          productId: action.payload.id,
          partnerId: action.payload.partnerProduct,
          enabled: action.payload.partnerEnabled ?? false,
        });
    },
    setProductPublication: (
      state,
      action: PayloadAction<{
        ids: string[];
        publication: AdminProduct['publication'];
      }>,
    ) => {
      state.products.forEach((p) => {
        if (action.payload.ids.includes(p.id)) p.publication = action.payload.publication;
      });
    },
    savePartner: (state, action: PayloadAction<PartnerPair>) => {
      state.partners = [
        ...state.partners.filter((p) => p.productId !== action.payload.productId),
        action.payload,
      ];
    },
    setCoupons: (state, action: PayloadAction<AdminCoupon[]>) => {
      state.coupons = action.payload;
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
      if (
        !state.stockHistory.productId ||
        state.stockHistory.productId === action.payload.productId
      ) {
        const exists = state.adjustments.some((entry) => entry.id === action.payload.id);
        state.adjustments = [
          action.payload,
          ...(state.stockHistory.page === 1
            ? state.adjustments.filter((entry) => entry.id !== action.payload.id)
            : []),
        ].slice(0, 10);
        if (!exists) state.stockHistory.total += 1;
        state.stockHistory.page = 1;
        state.stockHistory.pages = Math.max(1, Math.ceil(state.stockHistory.total / 10));
      }
      state.stockHistory.requestId = null;
      state.stockHistory.loading = false;
    },
    clearStockHistory: (state) => {
      state.adjustments = [];
      state.stockHistory = {
        total: 0,
        page: 1,
        pages: 1,
        productId: '',
        requestId: null,
        loading: false,
        error: null,
      };
    },
    stockHistoryStarted: (
      state,
      {
        payload,
      }: PayloadAction<{ requestId: string; page: number; productId: string; silent: boolean }>,
    ) => {
      if (state.stockHistory.productId !== payload.productId) state.adjustments = [];
      Object.assign(state.stockHistory, {
        requestId: payload.requestId,
        page: payload.page,
        productId: payload.productId,
        loading: !payload.silent,
        error: null,
      });
    },
    stockHistoryReceived: (
      state,
      { payload }: PayloadAction<{ requestId: string; data: StockAdjustmentPage }>,
    ) => {
      if (state.stockHistory.requestId === payload.requestId) {
        state.adjustments = payload.data.adjustments;
        Object.assign(state.stockHistory, {
          total: payload.data.total,
          page: payload.data.page,
          pages: payload.data.pages,
          productId: payload.data.productId,
        });
      }
    },
    stockHistoryFailed: (
      state,
      { payload }: PayloadAction<{ requestId: string; message: string }>,
    ) => {
      if (state.stockHistory.requestId === payload.requestId)
        state.stockHistory.error = payload.message;
    },
    stockHistoryFinished: (state, { payload }: PayloadAction<string>) => {
      if (state.stockHistory.requestId === payload) state.stockHistory.loading = false;
    },
    setAdminOrders: (state, action: PayloadAction<AdminOrder[]>) => {
      state.orders = action.payload;
    },
    replaceAdminOrder: (state, action: PayloadAction<AdminOrder>) => {
      const i = state.orders.findIndex((o) => o.id === action.payload.id);
      if (i >= 0) state.orders[i] = action.payload;
      else state.orders.unshift(action.payload);
    },
    decrementDeliveredStock: (state, action: PayloadAction<Record<string, number>>) => {
      state.products.forEach((p) => {
        p.stock = Math.max(0, p.stock - (action.payload[p.id] ?? 0));
      });
    },
    setCustomerDetail: (state, action: PayloadAction<AdminState['customerDetail']>) => {
      state.customerDetail = action.payload;
    },
    setAdminCustomers: (state, action: PayloadAction<AdminState['customers']>) => {
      state.customers = action.payload;
    },
    replaceAdminCustomer: (state, action: PayloadAction<AdminState['customers'][number]>) => {
      const index = state.customers.findIndex((entry) => entry.id === action.payload.id);
      if (index >= 0) state.customers[index] = action.payload;
      if (state.customerDetail?.customer.id === action.payload.id)
        state.customerDetail.customer = action.payload;
    },
    removeAdminCustomer: (state, action: PayloadAction<string>) => {
      state.customers = state.customers.filter((entry) => entry.id !== action.payload);
      if (state.customerDetail?.customer.id === action.payload) state.customerDetail = null;
    },
    setCustomerActive: (state, action: PayloadAction<{ id: string; active: boolean }>) => {
      const customer = state.customers.find((c) => c.id === action.payload.id);
      if (customer) customer.active = action.payload.active;
    },
    setDelivery: (
      state,
      action: PayloadAction<{
        delivery: AdminState['delivery'];
        paymentMethods: AdminState['paymentMethods'];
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
          if (p.category === oldName) p.category = action.payload.name as AdminProduct['category'];
        });
      }
    },
    removeCategory: (state, action: PayloadAction<string>) => {
      state.categories = state.categories.filter((category) => category.id !== action.payload);
    },
    setCatalog: (
      state,
      action: PayloadAction<Pick<AdminState, 'categories' | 'brands' | 'attributes'>>,
    ) => {
      state.categories = action.payload.categories;
      state.brands = action.payload.brands;
      state.attributes = action.payload.attributes;
    },
    upsertCatalogItem: (state, action: PayloadAction<AdminCatalogItem>) => {
      const item = action.payload;
      if (item.type === 'category') {
        const category = { ...item, image: item.image || '' };
        const index = state.categories.findIndex((value) => value.id === item.id);
        if (index < 0) state.categories.push(category);
        else state.categories[index] = category;
      } else if (item.type === 'brand') {
        const index = state.brands.findIndex((value) => value.id === item.id);
        if (index < 0) state.brands.push(item);
        else state.brands[index] = item;
      } else {
        const index = state.attributes.findIndex((value) => value.id === item.id);
        if (index < 0) state.attributes.push(item);
        else state.attributes[index] = item;
      }
    },
    removeCatalogItem: (
      state,
      action: PayloadAction<{ id: string; type: AdminCatalogItem['type'] }>,
    ) => {
      const { id, type } = action.payload;
      if (type === 'category') state.categories = state.categories.filter((item) => item.id !== id);
      else if (type === 'brand') state.brands = state.brands.filter((item) => item.id !== id);
      else state.attributes = state.attributes.filter((item) => item.id !== id);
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
    setAttributes: (state, action: PayloadAction<AdminCatalogItem[]>) => {
      state.attributes = action.payload;
    },
  },
});
export const {
  hydrateAdmin,
  setAdminReady,
  setAdminPending,
  setAdminError,
  setAdminProducts,
  removeAdminProduct,
  upsertAdminProduct,
  setProductPublication,
  savePartner,
  upsertCoupon,
  setCoupons,
  removeCoupon,
  addStockAdjustment,
  clearStockHistory,
  stockHistoryStarted,
  stockHistoryReceived,
  stockHistoryFailed,
  stockHistoryFinished,
  replaceAdminOrder,
  setAdminOrders,
  decrementDeliveredStock,
  setCustomerActive,
  setAdminCustomers,
  setCustomerDetail,
  replaceAdminCustomer,
  removeAdminCustomer,
  setDelivery,
  setAdminProfile,
  upsertCategory,
  setCategories,
  setCatalog,
  upsertCatalogItem,
  removeCatalogItem,
  removeCategory,
  upsertBrand,
  setAttributes,
} = adminSlice.actions;
export default adminSlice.reducer;
