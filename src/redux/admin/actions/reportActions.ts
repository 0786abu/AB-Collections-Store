import { nanoid } from '@reduxjs/toolkit';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/static-request';
import type { AdminThunk } from '../store';
import { started, received, failed, finished, type Report } from '../slices/reportSlice';
export const GetReport =
  (from: string, to: string): AdminThunk =>
  async (dispatch) => {
    const id = nanoid();
    dispatch(started(id));
    try {
      const { data } = await api.get<Report>('/admin/reports', { params: { from, to } });
      dispatch(received({ id, data }));
      return true;
    } catch (error) {
      dispatch(failed({ id, message: errorMessage(error) }));
      return false;
    } finally {
      dispatch(finished(id));
    }
  };
