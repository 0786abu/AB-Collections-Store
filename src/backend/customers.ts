import type { UserRecord } from './models/User';
import type { Types } from 'mongoose';
export const customerFields = 'name email phone city active addresses avatar createdAt __v';
export function customerData(
  user: Pick<UserRecord, 'name' | 'email' | 'phone' | 'city' | 'active' | 'createdAt'> & {
    _id: Types.ObjectId;
    __v?: number;
    avatar?: string;
    addresses?: UserRecord['addresses'];
  },
) {
  return {
    id: user._id.toString(),
    name: user.name,
    avatar: user.avatar || '',
    email: user.email,
    phone: user.phone || '',
    city: user.city || '',
    active: user.active,
    joinedAt: user.createdAt.toISOString(),
    version: user.__v || 0,
    addresses: (user.addresses || []).map((address) => ({
      id: address._id.toString(),
      label: address.label || 'Home',
      name: address.name || '',
      phone: address.phone || '',
      street: address.street || '',
      city: address.city || '',
      province: address.province || '',
      postcode: address.postcode || '',
      isDefault: address.isDefault,
    })),
  };
}
