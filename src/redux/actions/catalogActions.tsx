import type { AppThunk } from '../store';
import { setProducts, setProductLoading, setCatalogError } from '../slices/catalogSlice';
import { products } from '@/data/products';
import { errorMessage, staticRequest } from '@/lib/static-request';
export const GetProducts = (): AppThunk<Promise<void>> => async (dispatch) => {
  dispatch(setProductLoading());
  try {
    const data = await staticRequest(products);
    dispatch(setProducts(data));
  } catch (error) {
    dispatch(setCatalogError(errorMessage(error)));
  } finally {
    dispatch(setProductLoading(false));
  }
};
