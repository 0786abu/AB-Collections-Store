'use client';
import { createContext } from 'react';
import type { ReactReduxContextValue } from 'react-redux';
import type { AdminRootState } from './store';

export const AdminReduxContext = createContext<ReactReduxContextValue<AdminRootState> | null>(null);
