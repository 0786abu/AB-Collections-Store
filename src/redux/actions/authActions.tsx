import toast from 'react-hot-toast';
import type { AppThunk } from '../store';
import type { UserProfile } from '@/types';
import { sampleUser } from '@/data/account';
import { errorMessage, staticRequest } from '@/lib/static-request';
import {
  setUser,
  setSampleUser,
  setRegisterloading,
  setUserLoading,
  setLogoutLoading,
  setUploadLoading,
  setAuthError,
} from '../slices/authSlice';
type Router = { push: (path: string) => void };
export const RegisterUser =
  (
    user: { name: string; email: string; password: string },
    onSuccess: () => void,
    router: Router,
  ): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setRegisterloading());
    try {
      if (!user.name.trim() || !/^\S+@\S+\.\S+$/.test(user.email) || user.password.length < 8)
        throw new Error('Enter a name, valid email and a password of at least 8 characters.');
      const data = await staticRequest({
        user: {
          ...sampleUser,
          id: crypto.randomUUID(),
          name: user.name,
          displayName: user.name.split(' ')[0],
          email: user.email,
        },
        message: 'Your local account is ready',
      });
      dispatch(setUser(data.user));
      dispatch(setSampleUser(data.user));
      // Passwords are deliberately not persisted in this frontend-only application.
      localStorage.setItem('ab_collections_user_email', JSON.stringify(data.user.email));
      toast.success(data.message);
      onSuccess();
      router.push('/account');
      return true;
    } catch (error) {
      const message = errorMessage(error);
      toast.error(message);
      dispatch(setAuthError(message));
      return false;
    } finally {
      dispatch(setRegisterloading(false));
    }
  };
export const LoginUser =
  (email: string, password: string, router: Router): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    dispatch(setUserLoading());
    try {
      if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8)
        throw new Error('Enter a valid email and a password of at least 8 characters.');
      const previous = getState().auth.sampleuser;
      const user = await staticRequest(
        previous?.email === email
          ? previous
          : { ...sampleUser, email, name: 'Your account', displayName: 'You' },
      );
      dispatch(setUser(user));
      toast.success('Signed into the local demo');
      router.push('/account');
      return true;
    } catch (error) {
      const message = errorMessage(error);
      toast.error(message);
      dispatch(setAuthError(message));
      return false;
    } finally {
      dispatch(setUserLoading(false));
    }
  };
export const LogoutUser =
  (router: Router): AppThunk<Promise<void>> =>
  async (dispatch) => {
    dispatch(setLogoutLoading());
    try {
      await staticRequest(null);
      dispatch(setUser(null));
      toast.success('Signed out');
      router.push('/login');
    } catch (error) {
      dispatch(setAuthError(errorMessage(error)));
    } finally {
      dispatch(setLogoutLoading(false));
    }
  };
export const UpdateProfile =
  (user: UserProfile): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setUserLoading());
    try {
      if (!user.name.trim() || !/^\S+@\S+\.\S+$/.test(user.email))
        throw new Error('Enter your full name and a valid email.');
      const data = await staticRequest(user);
      dispatch(setUser(data));
      dispatch(setSampleUser(data));
      toast.success('Profile saved');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      dispatch(setAuthError(errorMessage(error)));
      return false;
    } finally {
      dispatch(setUserLoading(false));
    }
  };
export const UploadAvatar =
  (file: File): AppThunk<Promise<void>> =>
  async (dispatch, getState) => {
    dispatch(setUploadLoading());
    try {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024)
        throw new Error('Choose a JPG, PNG or WebP image smaller than 2 MB.');
      const value = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const user = getState().auth.user ?? getState().auth.sampleuser ?? sampleUser;
      dispatch(setUser({ ...user, avatar: value }));
      dispatch(setSampleUser({ ...user, avatar: value }));
      toast.success('Photo updated');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      dispatch(setUploadLoading(false));
    }
  };
export const RequestPasswordReset =
  (email: string): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setUserLoading());
    try {
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email address.');
      const data = await staticRequest({ email, requestedAt: new Date().toISOString() });
      localStorage.setItem('ab_collections_recovery', JSON.stringify(data));
      toast.success('Recovery details saved locally');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      dispatch(setAuthError(errorMessage(error)));
      return false;
    } finally {
      dispatch(setUserLoading(false));
    }
  };
export const ChangePassword =
  (current: string, password: string, confirm: string): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setUserLoading());
    try {
      if (current.length < 8 || password.length < 8)
        throw new Error('Use a password of at least 8 characters.');
      if (password !== confirm) throw new Error('The new passwords must match.');
      await staticRequest(true);
      toast.success('Password form checked. No password change is saved in this local demo.');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      dispatch(setAuthError(errorMessage(error)));
      return false;
    } finally {
      dispatch(setUserLoading(false));
    }
  };
