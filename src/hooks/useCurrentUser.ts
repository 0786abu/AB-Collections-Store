'use client';
import { useAppSelector } from '@/redux/hooks';
import { sampleUser } from '@/data/account';
export const useCurrentUser = () =>
  useAppSelector((s) => s.auth.user ?? s.auth.sampleuser) ?? sampleUser;
