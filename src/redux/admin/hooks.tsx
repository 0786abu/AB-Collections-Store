'use client';
import { createDispatchHook, createSelectorHook } from 'react-redux';
import { AdminReduxContext } from './context';
import type { AdminDispatch, AdminRootState } from './store';
export const useAdminDispatch = createDispatchHook(AdminReduxContext).withTypes<AdminDispatch>();
export const useAdminSelector = createSelectorHook(AdminReduxContext).withTypes<AdminRootState>();
