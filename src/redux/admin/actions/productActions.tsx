import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { AdminProduct, PartnerPair } from '@/components/admin/lib/types';
import type { AdminThunk } from '../store';
import {
  setAdminPending,
  setAdminError,
  setAdminProducts,
  upsertAdminProduct,
  removeAdminProduct,
} from '../slices/adminSlice';

export function productForm(product: AdminProduct, files: Map<string, File>) {
  const form = new FormData();
  const {
    name,
    shortName,
    sku,
    brand,
    category,
    description,
    price,
    originalPrice,
    stock,
    lowStock,
    condition,
    publication,
    tags,
    specs,
    bundleEligible,
    newArrival,
    bestSeller,
    premium,
    version,
  } = product;
  const images = product.images.map((src, index) => {
    const file = files.get(src);
    if (file) {
      form.append(`image${index}`, file);
      return '';
    }
    return src;
  });
  form.append(
    'data',
    JSON.stringify({
      name,
      shortName,
      sku,
      brand,
      category,
      description,
      price,
      originalPrice,
      stock,
      lowStock,
      condition,
      publication,
      tags,
      specs,
      bundleEligible,
      newArrival,
      bestSeller,
      premium,
      version,
      images,
    }),
  );
  return form;
}

export const GetProducts = (): AdminThunk => async (dispatch, getState) => {
  if (getState().admin.pending.products) return false;
  dispatch(setAdminPending({ key: 'products', value: true }));
  dispatch(setAdminError(null));
  try {
    const { data } = await api.get<{ products: AdminProduct[]; pages: number }>('/admin/products');
    const products = [...data.products];
    for (let page = 2; page <= data.pages; page++) {
      const next = await api.get<{ products: AdminProduct[] }>(`/admin/products?page=${page}`);
      products.push(...next.data.products);
    }
    dispatch(setAdminProducts(products));
    return true;
  } catch (error) {
    const message = errorMessage(error);
    dispatch(setAdminError(message));
    toast.error(message);
    return false;
  } finally {
    dispatch(setAdminPending({ key: 'products', value: false }));
  }
};

export const GetProduct =
  (id: string): AdminThunk =>
  async (dispatch) => {
    dispatch(setAdminPending({ key: 'productDetail', value: true }));
    dispatch(setAdminError(null));
    try {
      const { data } = await api.get<{ product: AdminProduct }>(
        `/admin/products/${encodeURIComponent(id)}`,
      );
      dispatch(upsertAdminProduct(data.product));
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'productDetail', value: false }));
    }
  };

export const CreateProduct =
  (product: AdminProduct, files: Map<string, File>): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.product) return false;
    dispatch(setAdminPending({ key: 'product', value: true }));
    dispatch(setAdminError(null));
    try {
      const { data } = await api.post<{ product: AdminProduct; message: string }>(
        '/admin/products',
        productForm(product, files),
        { timeout: 120000 },
      );
      dispatch(upsertAdminProduct(data.product));
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'product', value: false }));
    }
  };

export const UpdateProduct =
  (product: AdminProduct, files: Map<string, File>): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.product) return false;
    dispatch(setAdminPending({ key: 'product', value: true }));
    dispatch(setAdminError(null));
    try {
      const { data } = await api.put<{ product: AdminProduct; message: string }>(
        `/admin/products/${encodeURIComponent(product.id)}`,
        productForm(product, files),
        { timeout: 120000 },
      );
      dispatch(upsertAdminProduct(data.product));
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'product', value: false }));
    }
  };

export const SaveProduct = (product: AdminProduct, files = new Map<string, File>()): AdminThunk =>
  product.id ? UpdateProduct(product, files) : CreateProduct(product, files);

export const DeleteProduct =
  (product: AdminProduct): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.deleteProduct) return false;
    dispatch(setAdminPending({ key: 'deleteProduct', value: true }));
    dispatch(setAdminError(null));
    try {
      const { data } = await api.delete<{ message: string }>(
        `/admin/products/${encodeURIComponent(product.id)}?version=${product.version}`,
        { timeout: 60000 },
      );
      dispatch(removeAdminProduct(product.id));
      await dispatch(GetProducts());
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'deleteProduct', value: false }));
    }
  };

export const PublishProducts =
  (ids: string[], publication: AdminProduct['publication']): AdminThunk =>
  async (dispatch, getState) => {
    if (getState().admin.pending.publication) return false;
    dispatch(setAdminPending({ key: 'publication', value: true }));
    dispatch(setAdminError(null));
    try {
      for (const id of ids) {
        const product = getState().admin.products.find((item) => item.id === id);
        if (!product) throw new Error('Product not found. Reload the list.');
        const { data } = await api.patch<{ product: AdminProduct }>(
          `/admin/products/${encodeURIComponent(id)}`,
          { publication, version: product.version },
        );
        dispatch(upsertAdminProduct(data.product));
      }
      toast.success('Product visibility updated.');
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'publication', value: false }));
    }
  };

export function SavePartner(pair: PartnerPair): AdminThunk {
  return async (dispatch, getState) => {
    if (getState().admin.pending.partner) return false;
    dispatch(setAdminPending({ key: 'partner', value: true }));
    dispatch(setAdminError(null));
    try {
      const product = getState().admin.products.find((item) => item.id === pair.productId);
      if (!product) throw new Error('Select a main product.');
      const { data } = await api.put<{ product: AdminProduct; message: string }>(
        '/admin/products/' + encodeURIComponent(product.id) + '/partner',
        {
          partnerProduct: pair.partnerId || null,
          partnerEnabled: pair.enabled,
          version: product.version,
        },
      );
      dispatch(upsertAdminProduct(data.product));
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAdminError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setAdminPending({ key: 'partner', value: false }));
    }
  };
}
