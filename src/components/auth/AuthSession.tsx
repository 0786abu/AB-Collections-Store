'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { ExpireSession, GetSession } from '@/redux/actions/authActions';
import { AUTH_STORAGE_EVENT, USER_STORAGE_KEY } from '@/lib/auth-storage';

export default function AuthSession() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const { checked, authenticated, expiresAt } = useAppSelector((state) => state.auth);
  const protectedPage = /^\/(account|admin|checkout|wishlist)(\/|$)/.test(pathname);

  useEffect(() => {
    let pending = false;
    async function refreshSession() {
      if (pending || document.visibilityState === 'hidden') return;
      pending = true;
      try {
        await dispatch(GetSession());
      } finally {
        pending = false;
      }
    }
    function unauthorized() {
      dispatch(ExpireSession());
    }
    function storageChanged(event: StorageEvent) {
      if (event.key === USER_STORAGE_KEY || event.key === null) void refreshSession();
    }
    void refreshSession();
    const interval = window.setInterval(() => void refreshSession(), 300000);
    window.addEventListener('focus', refreshSession);
    document.addEventListener('visibilitychange', refreshSession);
    window.addEventListener('storage', storageChanged);
    window.addEventListener(AUTH_STORAGE_EVENT, refreshSession);
    window.addEventListener('ab:unauthorized', unauthorized);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshSession);
      document.removeEventListener('visibilitychange', refreshSession);
      window.removeEventListener('storage', storageChanged);
      window.removeEventListener(AUTH_STORAGE_EVENT, refreshSession);
      window.removeEventListener('ab:unauthorized', unauthorized);
    };
  }, [dispatch]);

  useEffect(() => {
    if (!expiresAt || !authenticated) return;
    function checkExpiry() {
      if (expiresAt !== null && Date.now() >= expiresAt) dispatch(ExpireSession());
    }
    checkExpiry();
    const timer = window.setInterval(checkExpiry, 1000);
    return () => window.clearInterval(timer);
  }, [dispatch, authenticated, expiresAt]);

  useEffect(() => {
    if (checked && !authenticated && protectedPage) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [checked, authenticated, protectedPage, pathname, router]);
  return null;
}
