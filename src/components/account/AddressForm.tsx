'use client';
import { useState } from 'react';
import { LuHouse, LuBuilding2, LuMapPin, LuArrowRight } from 'react-icons/lu';
import type { Address } from '@/types';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { SaveAddress } from '@/redux/actions/accountActions';
import Button from '../ui/Button';
export default function AddressForm({
  address,
  onSaved,
  onCancel,
}: {
  address?: Address;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const dispatch = useAppDispatch();
  const loading = useAppSelector((s) => s.account.loading);
  const [label, setLabel] = useState<Address['label']>(address?.label ?? 'Home');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data: Address = {
      id: address?.id ?? '',
      label,
      name: String(fd.get('name')),
      phone: String(fd.get('phone')),
      street: String(fd.get('street')),
      city: String(fd.get('city')),
      province: String(fd.get('province')),
      postcode: String(fd.get('postcode') ?? ''),
      isDefault: fd.get('default') === 'on',
    };
    if (await dispatch(SaveAddress(data))) onSaved();
  }
  return (
    <form onSubmit={submit} className="soft-panel p-5 sm:p-6">
      <h3>{address ? 'Edit your address' : 'Add a new address'}</h3>
      <p className="muted text-xs mt-2 mb-5">
        Fill in your details to save a new delivery address.
      </p>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <span className="field-label">Address label</span>
          <div className="flex gap-2">
            {[
              { name: 'Home', icon: LuHouse },
              { name: 'Work', icon: LuBuilding2 },
              { name: 'Other', icon: LuMapPin },
            ].map((t) => (
              <button
                type="button"
                key={t.name}
                className={`pill ${label === t.name ? 'tinted' : ''}`}
                onClick={() => setLabel(t.name as Address['label'])}
              >
                <t.icon size={14} />
                {t.name}
              </button>
            ))}
          </div>
        </div>
        {[
          { name: 'name', label: 'Full name', required: true },
          { name: 'phone', label: 'Phone number', required: true },
          { name: 'street', label: 'Street address', required: true },
          { name: 'city', label: 'City', required: true },
        ].map((f) => (
          <div key={f.name}>
            <label className="field-label" htmlFor={`address-${f.name}`}>
              {f.label}
            </label>
            <input
              className="field"
              id={`address-${f.name}`}
              name={f.name}
              defaultValue={(address?.[f.name as keyof Address] as string) ?? ''}
              type={f.name === 'phone' ? 'tel' : 'text'}
              required={f.required}
              maxLength={200}
            />
          </div>
        ))}
        <div>
          <label className="field-label" htmlFor="address-province">
            Province
          </label>
          <select
            className="field"
            name="province"
            id="address-province"
            defaultValue={address?.province ?? 'Punjab'}
          >
            {[
              'Punjab',
              'Sindh',
              'Khyber Pakhtunkhwa',
              'Balochistan',
              'Islamabad',
              'Gilgit-Baltistan',
              'Azad Kashmir',
            ].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="address-postcode">
            Postal code (optional)
          </label>
          <input
            className="field"
            name="postcode"
            id="address-postcode"
            defaultValue={address?.postcode}
            maxLength={8}
          />
        </div>
      </div>
      <div className="flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center mt-5">
        <label className="flex gap-2 items-center text-xs">
          <input
            className="checkbox"
            name="default"
            type="checkbox"
            defaultChecked={address?.isDefault}
          />
          Set as default delivery address
        </label>
        <div className="flex gap-3">
          <Button size="small" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="gold" size="small" type="submit" disabled={loading}>
            {loading ? 'Saving…' : 'Save address'}
            <LuArrowRight size={13} />
          </Button>
        </div>
      </div>
    </form>
  );
}
