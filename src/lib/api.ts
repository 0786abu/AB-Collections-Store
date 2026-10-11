import axios from 'axios';
/** Prepared for integration; static actions do not call this client yet. */
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});
