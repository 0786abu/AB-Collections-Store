import type { UserSummary } from '@/redux/slices/authSlice';
export const USER_STORAGE_KEY = 'ab_collections_user';
export const AUTH_STORAGE_EVENT = 'ab:auth-changed';
export function saveUserSummary(user: UserSummary) {
  const summary: UserSummary = { name: user.name, email: user.email, avatar: user.avatar };
  try {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(summary));
  } catch {}
  return summary;
}
export function readUserSummary(): UserSummary | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const saved: unknown = JSON.parse(raw);
    if (
      !saved ||
      typeof saved !== 'object' ||
      !('name' in saved) ||
      !('email' in saved) ||
      typeof saved.name !== 'string' ||
      typeof saved.email !== 'string'
    )
      return null;
    const avatar =
      'avatar' in saved &&
      typeof saved.avatar === 'string' &&
      saved.avatar.length <= 2048 &&
      /^https:\/\/res\.cloudinary\.com\/[a-z\d_-]+\/image\/upload\/[^\s?#]+$/i.test(saved.avatar)
        ? saved.avatar
        : undefined;
    return { name: saved.name.slice(0, 80), email: saved.email.slice(0, 254), avatar };
  } catch {
    return null;
  }
}
export function removeUserSummary() {
  try {
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem('ab_collections_user_email');
    localStorage.removeItem('ab_collections_recovery');
  } catch {}
}
