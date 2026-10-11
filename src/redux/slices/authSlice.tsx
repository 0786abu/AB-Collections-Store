import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { UserProfile } from '@/types';
const initialState = {
  user: null as UserProfile | null,
  sampleuser: null as UserProfile | null,
  userloading: false,
  registerloading: false,
  logoutloading: false,
  uploadloading: false,
  error: null as string | null,
  tab: null as string | null,
};
const authSlice = createSlice({
  name: 'Auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<UserProfile | null>) => {
      state.user = action.payload;
      state.userloading = false;
      state.error = null;
    },
    setSampleUser: (state, action: PayloadAction<UserProfile | null>) => {
      state.sampleuser = action.payload;
    },
    setRegisterloading: (state, action: PayloadAction<boolean | undefined>) => {
      state.registerloading = action.payload ?? true;
    },
    setUserLoading: (state, action: PayloadAction<boolean | undefined>) => {
      state.userloading = action.payload ?? true;
    },
    setLogoutLoading: (state, action: PayloadAction<boolean | undefined>) => {
      state.logoutloading = action.payload ?? true;
    },
    setUploadLoading: (state, action: PayloadAction<boolean | undefined>) => {
      state.uploadloading = action.payload ?? true;
    },
    setAuthError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setTab: (state, action: PayloadAction<string | null>) => {
      state.tab = action.payload;
    },
  },
});
export const {
  setUser,
  setSampleUser,
  setRegisterloading,
  setUserLoading,
  setLogoutLoading,
  setUploadLoading,
  setAuthError,
  setTab,
} = authSlice.actions;
export default authSlice.reducer;
