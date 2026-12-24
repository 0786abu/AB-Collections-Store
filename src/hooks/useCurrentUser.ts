'use client';
import { useAppSelector } from '@/redux/hooks';
export const useCurrentUser = () => useAppSelector((s) => s.auth.profile);
