import toast from 'react-hot-toast';
import type { AppThunk } from '../store';
import { setAccountLoading, setAccountError } from '../slices/accountSlice';
import { errorMessage, staticRequest } from '@/lib/static-request';
export interface ContactMessage {
  name: string;
  email: string;
  topic: string;
  phone: string;
  reference: string;
  message: string;
  attachment: string | null;
}
export const SendMessage =
  (message: ContactMessage): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    dispatch(setAccountLoading());
    try {
      if (
        !message.name.trim() ||
        !/^\S+@\S+\.\S+$/.test(message.email) ||
        message.message.trim().length < 10
      )
        throw new Error('Enter your name, a valid email and a message of at least 10 characters.');
      const data = await staticRequest({
        ...message,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      });
      const previous = JSON.parse(
        localStorage.getItem('ab_collections_messages') ?? '[]',
      ) as unknown[];
      localStorage.setItem(
        'ab_collections_messages',
        JSON.stringify([data, ...previous].slice(0, 50)),
      );
      toast.success('Your message has been saved locally');
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      dispatch(setAccountError(errorMessage(error)));
      return false;
    } finally {
      dispatch(setAccountLoading(false));
    }
  };
