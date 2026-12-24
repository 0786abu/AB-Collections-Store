import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { AdminThunk } from '../store';
import {
  dashboardLoading,
  dashboardReceived,
  dashboardError,
  type DashboardData,
} from '../slices/dashboardSlice';
export const GetDashboard = (): AdminThunk => async (dispatch, getState) => {
  if (getState().dashboard.loading) return false;
  dispatch(dashboardLoading(true));
  dispatch(dashboardError(null));
  try {
    const { data } = await api.get<DashboardData>('/admin/dashboard');
    dispatch(dashboardReceived(data));
    return true;
  } catch (error) {
    dispatch(dashboardError(errorMessage(error)));
    return false;
  } finally {
    dispatch(dashboardLoading(false));
  }
};
