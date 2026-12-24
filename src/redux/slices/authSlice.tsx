import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { UserProfile } from '@/types';
export type UserSummary = Pick<UserProfile, 'name' | 'email' | 'avatar'>;
const initialState = {
  user: null as UserSummary | null,
  profile: null as UserProfile | null,
  authenticated: false,
  checked: false,
  expiresAt: null as number | null,
  userloading: false,
  registerloading: false,
  verifyloading: false,
  resendloading: false,
  logoutloading: false,
  profileloading: false,
  uploadloading: false,
  passwordloading: false,
  error: null as string | null,
};
const authSlice = createSlice({
  name: 'Auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<UserSummary | null>) => {
      state.user = action.payload;
    },
    setProfile: (state, action: PayloadAction<UserProfile | null>) => {
      state.profile = action.payload;
    },
    setSession: (state, action: PayloadAction<{ user: UserSummary; expiresAt: number }>) => {
      state.user = action.payload.user;
      state.expiresAt = action.payload.expiresAt;
      state.authenticated = true;
      state.checked = true;
      state.error = null;
    },
    clearAuth: () => ({ ...initialState, checked: true }),
    setAuthChecked: (state, action: PayloadAction<boolean>) => {
      state.checked = action.payload;
    },
    setUserLoading: (state, action: PayloadAction<boolean>) => {
      state.userloading = action.payload;
    },
    setRegisterloading: (state, action: PayloadAction<boolean>) => {
      state.registerloading = action.payload;
    },
    setVerifyLoading: (state, action: PayloadAction<boolean>) => {
      state.verifyloading = action.payload;
    },
    setResendLoading: (state, action: PayloadAction<boolean>) => {
      state.resendloading = action.payload;
    },
    setLogoutLoading: (state, action: PayloadAction<boolean>) => {
      state.logoutloading = action.payload;
    },
    setProfileLoading: (state, action: PayloadAction<boolean>) => {
      state.profileloading = action.payload;
    },
    setUploadLoading: (state, action: PayloadAction<boolean>) => {
      state.uploadloading = action.payload;
    },
    setPasswordLoading: (state, action: PayloadAction<boolean>) => {
      state.passwordloading = action.payload;
    },
    setAuthError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});
export const {
  setUser,
  setProfile,
  setSession,
  clearAuth,
  setAuthChecked,
  setUserLoading,
  setRegisterloading,
  setVerifyLoading,
  setResendLoading,
  setLogoutLoading,
  setProfileLoading,
  setUploadLoading,
  setPasswordLoading,
  setAuthError,
} = authSlice.actions;
export default authSlice.reducer;
