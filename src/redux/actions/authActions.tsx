import axios from 'axios';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import { AUTH_STORAGE_EVENT, removeUserSummary, saveUserSummary } from '@/lib/auth-storage';
import type { UserProfile } from '@/types';
import type { Dispatch } from '@reduxjs/toolkit';
import type { AppThunk } from '../store';
import {
  clearAuth,
  setAuthError,
  setSession,
  setProfile,
  setUserLoading,
  setRegisterloading,
  setVerifyLoading,
  setResendLoading,
  setLogoutLoading,
  setProfileLoading,
  setUploadLoading,
  setPasswordLoading,
} from '../slices/authSlice';
import { resetAccount } from '../slices/accountSlice';

type Router = { push: (path: string) => void; refresh?: () => void };
let sessionGeneration = 0;
type SessionData = { user: UserProfile; expiresAt: number; message: string };
function applySession(dispatch: Dispatch, data: SessionData, profile = false) {
  dispatch(setSession({ user: saveUserSummary(data.user), expiresAt: data.expiresAt }));
  if (profile) dispatch(setProfile(data.user));
}
function loginDestination() {
  const next = new URLSearchParams(window.location.search).get('next');
  if (next && /^\/(account|admin|checkout|wishlist)(\/|\?|$)/.test(next) && !next.includes('\\'))
    return next;
  return '/account';
}
export const ExpireSession =
  (notify = true): AppThunk =>
  (dispatch, getState) => {
    sessionGeneration += 1;
    const hadSession = getState().auth.authenticated;
    removeUserSummary();
    dispatch(clearAuth());
    dispatch(resetAccount());
    if (notify && hadSession) toast.error('Your session has expired. Please sign in again.');
  };
export const RegisterUser =
  (values: { name: string; email: string; password: string }): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setRegisterloading(true));
    dispatch(setAuthError(null));
    try {
      const { data } = await api.post('/auth/register', values);
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAuthError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setRegisterloading(false));
    }
  };
export const VerifyRegistration =
  (email: string, otp: string, password: string, router: Router): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setVerifyLoading(true));
    dispatch(setAuthError(null));
    try {
      const { data } = await api.post<SessionData>('/auth/verify-otp', { email, otp, password });
      sessionGeneration += 1;
      dispatch(resetAccount());
      dispatch(setProfile(null));
      applySession(dispatch, data);
      window.dispatchEvent(new Event(AUTH_STORAGE_EVENT));
      toast.success(data.message);
      router.push(loginDestination());
      router.refresh?.();
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAuthError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setVerifyLoading(false));
    }
  };
export const ResendRegistrationOtp =
  (email: string): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setResendLoading(true));
    dispatch(setAuthError(null));
    try {
      const { data } = await api.post('/auth/resend-otp', { email });
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAuthError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setResendLoading(false));
    }
  };
export const LoginUser =
  (email: string, password: string, router: Router): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setUserLoading(true));
    dispatch(setAuthError(null));
    try {
      const { data } = await api.post<SessionData>('/auth/login', { email, password });
      sessionGeneration += 1;
      dispatch(resetAccount());
      dispatch(setProfile(null));
      applySession(dispatch, data);
      window.dispatchEvent(new Event(AUTH_STORAGE_EVENT));
      toast.success(data.message);
      router.push(loginDestination());
      router.refresh?.();
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAuthError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setUserLoading(false));
    }
  };
export const LogoutUser =
  (router: Router): AppThunk<Promise<void>> =>
  async (dispatch) => {
    dispatch(setLogoutLoading(true));
    dispatch(setAuthError(null));
    try {
      const { data } = await api.post('/auth/logout');
      dispatch(ExpireSession(false));
      window.dispatchEvent(new Event(AUTH_STORAGE_EVENT));
      toast.success(data.message);
      router.push('/login');
      router.refresh?.();
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAuthError(message));
      toast.error(message);
    } finally {
      dispatch(setLogoutLoading(false));
    }
  };
export const GetSession = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
  const generation = sessionGeneration;
  try {
    const { data } = await api.get<SessionData>('/auth/session');
    if (generation !== sessionGeneration) return;
    if (getState().auth.user?.email && getState().auth.user?.email !== data.user.email) {
      sessionGeneration += 1;
      dispatch(resetAccount());
      dispatch(setProfile(null));
    }
    applySession(dispatch, data);
  } catch (error) {
    if (generation !== sessionGeneration) return;
    if (axios.isAxiosError(error) && error.response?.status === 401) dispatch(ExpireSession());
    else dispatch(setAuthError('Unable to verify your session. Please retry.'));
  }
};
export const GetProfile = (): AppThunk<Promise<void>> => async (dispatch) => {
  const generation = sessionGeneration;
  dispatch(setProfileLoading(true));
  dispatch(setAuthError(null));
  try {
    const { data } = await api.get<SessionData>('/auth/me');
    if (generation !== sessionGeneration) return;
    applySession(dispatch, data, true);
  } catch (error) {
    if (generation !== sessionGeneration) return;
    if (axios.isAxiosError(error) && error.response?.status === 401) dispatch(ExpireSession());
    const message = errorMessage(error);
    dispatch(setAuthError(message));
    toast.error(message);
  } finally {
    dispatch(setProfileLoading(false));
  }
};
export const UpdateProfile =
  (user: UserProfile): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    const generation = sessionGeneration;
    dispatch(setProfileLoading(true));
    dispatch(setAuthError(null));
    try {
      const { name, displayName, phone, city, province } = user;
      const { data } = await api.patch<SessionData>('/auth/me', {
        name,
        displayName,
        phone,
        city,
        province,
      });
      if (generation !== sessionGeneration) return false;
      applySession(dispatch, data, true);
      toast.success(data.message);
      return true;
    } catch (error) {
      if (generation !== sessionGeneration) return false;
      if (axios.isAxiosError(error) && error.response?.status === 401) dispatch(ExpireSession());
      const message = errorMessage(error);
      dispatch(setAuthError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setProfileLoading(false));
    }
  };
export const UploadAvatar =
  (file: File): AppThunk<Promise<void>> =>
  async (dispatch) => {
    const generation = sessionGeneration;
    dispatch(setUploadLoading(true));
    dispatch(setAuthError(null));
    try {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024)
        throw new Error('Choose a JPG, PNG or WebP smaller than 2 MB.');
      const form = new FormData();
      form.append('avatar', file);
      const { data } = await api.post<SessionData>('/auth/avatar', form, { timeout: 45000 });
      if (generation !== sessionGeneration) return;
      applySession(dispatch, data, true);
      toast.success(data.message);
    } catch (error) {
      if (generation !== sessionGeneration) return;
      if (axios.isAxiosError(error) && error.response?.status === 401) dispatch(ExpireSession());
      const message = errorMessage(error);
      dispatch(setAuthError(message));
      toast.error(message);
    } finally {
      dispatch(setUploadLoading(false));
    }
  };
export const RequestPasswordReset =
  (email: string): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setPasswordLoading(true));
    dispatch(setAuthError(null));
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAuthError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setPasswordLoading(false));
    }
  };
export const ResetPassword =
  (email: string, otp: string, password: string, router: Router): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setPasswordLoading(true));
    dispatch(setAuthError(null));
    try {
      const { data } = await api.post('/auth/reset-password', { email, otp, password });
      dispatch(ExpireSession(false));
      toast.success(data.message);
      router.push('/login');
      router.refresh?.();
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setAuthError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setPasswordLoading(false));
    }
  };
export const ChangePassword =
  (current: string, password: string, confirm: string): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    const generation = sessionGeneration;
    dispatch(setPasswordLoading(true));
    dispatch(setAuthError(null));
    try {
      if (password !== confirm) throw new Error('The new passwords must match.');
      const { data } = await api.post<SessionData>('/auth/change-password', { current, password });
      if (generation !== sessionGeneration) return false;
      sessionGeneration += 1;
      applySession(dispatch, data, true);
      toast.success(data.message);
      return true;
    } catch (error) {
      if (generation !== sessionGeneration) return false;
      if (axios.isAxiosError(error) && error.response?.status === 401) dispatch(ExpireSession());
      const message = errorMessage(error);
      dispatch(setAuthError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setPasswordLoading(false));
    }
  };
