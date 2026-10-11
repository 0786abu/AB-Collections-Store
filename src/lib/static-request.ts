import axios from 'axios';
/** Replace each static call in redux/actions with your Axios API request. */
export async function staticRequest<T>(value: T): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 100));
  return value;
}
export const errorMessage = (error: unknown) => {
  if (axios.isAxiosError<{ message?: string; error?: string }>(error))
    return error.response?.data?.message || error.response?.data?.error || error.message;
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
};
