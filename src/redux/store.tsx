import { configureStore, type ThunkAction, type UnknownAction } from '@reduxjs/toolkit';
import catalog from './slices/catalogSlice';
import cart from './slices/cartSlice';
import bundle from './slices/bundleSlice';
import auth from './slices/authSlice';
import account from './slices/accountSlice';
import ui from './slices/uiSlice';
export const makeStore = () =>
  configureStore({ reducer: { catalog, cart, bundle, auth, account, ui } });
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
export type AppThunk<Return = void> = ThunkAction<Return, RootState, unknown, UnknownAction>;
