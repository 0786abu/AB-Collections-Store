import axios from 'axios';
/** Replace each static call in redux/actions with your Axios API request. */
export async function staticRequest<T>(value: T): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 100));
  return value;
}
export const errorMessage = (error: unknown) => {
  if (axios.isAxiosError<{ message?: string; error?: string }>(error)) {
    if (error.response?.status === 429) {
      const headers = error.response.headers;
      const retryAfter = headers?.['retry-after'] ?? headers?.['Retry-After'];
      const value =
        typeof retryAfter === 'string' || typeof retryAfter === 'number'
          ? String(retryAfter).trim()
          : '';
      const seconds = /^\d+$/.test(value) ? Number(value) : (Date.parse(value) - Date.now()) / 1000;
      if (!Number.isFinite(seconds) || seconds < 0)
        return 'Too many requests. Please wait a little before trying again.';
      let remaining = Math.max(1, Math.ceil(seconds));
      const hours = Math.floor(remaining / 3600);
      remaining %= 3600;
      const minutes = Math.floor(remaining / 60);
      remaining %= 60;
      const wait = [
        hours ? `${hours} hour${hours === 1 ? '' : 's'}` : '',
        minutes ? `${minutes} minute${minutes === 1 ? '' : 's'}` : '',
        remaining ? `${remaining} second${remaining === 1 ? '' : 's'}` : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `Too many requests. Please try again in ${wait}.`;
    }
    return error.response?.data?.message || error.response?.data?.error || error.message;
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
};
