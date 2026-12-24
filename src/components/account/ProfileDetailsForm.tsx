'use client';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { LuArrowRight } from 'react-icons/lu';
import { UpdateProfile } from '@/redux/actions/authActions';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import Button from '../ui/Button';
export default function ProfileDetailsForm() {
  const dispatch = useAppDispatch();
  const user = useCurrentUser();
  const loading = useAppSelector((s) => s.auth.profileloading);
  if (!user) return null;
  async function save(e: React.FormEvent<HTMLFormElement>) {
    if (!user) return;
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await dispatch(
      UpdateProfile({
        ...user,
        name: String(fd.get('name')),
        displayName: String(fd.get('displayName')),
        email: String(fd.get('email')),
        phone: String(fd.get('phone')),
        city: String(fd.get('city')),
        province: String(fd.get('province')),
      }),
    );
  }
  return (
    <form onSubmit={save} className="soft-panel p-5 sm:p-6">
      <h3 className="text-xl!">Personal details</h3>
      <p className="muted text-xs">
        The information we’ll use for your orders and communication.
      </p>
      <div className="grid sm:grid-cols-2 gap-4">
        {[
          { name: 'name', label: 'Full name', type: 'text' },
          { name: 'displayName', label: 'Display name', type: 'text' },
          { name: 'email', label: 'Email address', type: 'email' },
          { name: 'phone', label: 'Phone number', type: 'tel' },
          { name: 'city', label: 'City', type: 'text' },
        ].map((f) => (
          <div key={f.name}>
            <label className="field-label" htmlFor={`profile-${f.name}`}>
              {f.label}
            </label>
            <input
              id={`profile-${f.name}`}
              className="field"
              name={f.name}
              type={f.type}
              readOnly={f.name === 'email'}
              defaultValue={user[f.name as keyof typeof user]}
              required={f.name === 'name' || f.name === 'email'}
              maxLength={f.name === 'email' ? 254 : f.name === 'phone' ? 25 : 80}
            />
          </div>
        ))}
        <div>
          <label className="field-label" htmlFor="profile-province">
            Province
          </label>
          <select
            id="profile-province"
            className="field"
            name="province"
            defaultValue={user.province}
          >
            <option value="">Select province</option>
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
      </div>
      <div className="flex justify-between items-center mt-5 gap-3">
        <Button href="/account/addresses" variant="ghost" size="small" className="gold-text">
          Manage delivery addresses <LuArrowRight size={13} />
        </Button>
        <div className="flex gap-2">
          <Button type="reset" size="small">
            Reset
          </Button>
          <Button type="submit" variant="gold" size="small" disabled={loading}>
            {loading ? 'Saving…' : 'Save changes'}
            <LuArrowRight size={13} />
          </Button>
        </div>
      </div>
    </form>
  );
}
