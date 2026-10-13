import {
  configureStore,
  type ThunkAction,
  type UnknownAction,
} from "@reduxjs/toolkit";
import admin from "./slices/adminSlice";
export const makeAdminStore = () => configureStore({ reducer: { admin } });
export type AdminStore = ReturnType<typeof makeAdminStore>;
export type AdminRootState = ReturnType<AdminStore["getState"]>;
export type AdminDispatch = AdminStore["dispatch"];
export type AdminThunk<T = Promise<boolean>> = ThunkAction<
  T,
  AdminRootState,
  unknown,
  UnknownAction
>;
