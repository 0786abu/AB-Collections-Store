'use client';
import { useEffect, useRef, useState } from 'react';
import { LuCamera, LuMail, LuMapPin, LuUserRound } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { GetProfile, UpdateProfile, UploadAvatar } from '@/redux/actions/authActions';
import { setAdminProfile } from '@/redux/admin/slices/adminSlice';
import type { UserProfile } from '@/types';
import PasswordSettings from '@/components/account/PasswordSettings';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import { initials } from '../lib/utils';
import PageHeader from '../ui/PageHeader';
import Panel, { panelTitle } from '../ui/Panel';
import { Field, Toggle } from '../ui/Fields';
import Button from '../ui/Button';
import ProductThumb from '../ui/ProductThumb';
import { Badge } from '../ui/Badge';
export default function AdminProfilePage() {
  const dispatch = useAppDispatch();
  const { profile, profileloading, error } = useAppSelector((state) => state.auth);
  useEffect(() => {
    void dispatch(GetProfile());
  }, [dispatch]);
  if (!profile)
    return (
      <div className="py-20 text-center">
        <p role={error ? 'alert' : undefined}>{error || 'Loading your profile…'}</p>
        {error && (
          <Button loading={profileloading} onClick={() => dispatch(GetProfile())}>
            Try again
          </Button>
        )}
      </div>
    );
  return <AdminProfileEditor key={JSON.stringify(profile)} profile={profile} />;
}
function AdminProfileEditor({ profile }: { profile: UserProfile }) {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAppDispatch();
  const adminDispatch = useAdminDispatch();
  const { profileloading, uploadloading } = useAppSelector((state) => state.auth);
  const [form, setForm] = useState({
    ...state.profile,
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    city: profile.city,
    avatar: profile.avatar || '',
  });
  const input = useRef<HTMLInputElement>(null);
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const success = await dispatch(
      UpdateProfile({ ...profile, name: form.name, phone: form.phone, city: form.city }),
    );
    if (success) adminDispatch(setAdminProfile(form));
  }
  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void dispatch(UploadAvatar(file));
  }
  return (
    <>
      <PageHeader
        title="Your workspace identity."
        subtitle="A few personal details for a more considered workspace."
        section="My profile"
      />
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
        <Panel className="text-center">
          <div className="mx-auto mb-4 flex size-28 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-[#e5cf9f] to-[#b18745] text-[35px] font-serif text-white shadow-[5px_6px_18px_#9c80502a,-5px_-5px_13px_#ffffff]">
            {form.avatar ? (
              <ProductThumb
                src={form.avatar}
                name={form.name}
                className="size-28 rounded-full border-0"
                cover
              />
            ) : (
              initials(form.name)
            )}
          </div>
          <h2 className="text-[20px]! font-bold! leading-7!">{form.name}</h2>
          <p className="text-[11px] text-[#9a8971]">{form.title}</p>
          <div className="mt-3">
            <Badge>Admin workspace</Badge>
          </div>
          <Button className="mt-5" loading={uploadloading} onClick={() => input.current?.click()}>
            <LuCamera size={15} />
            Change photo
          </Button>
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            disabled={uploadloading}
            onChange={handlePhotoChange}
          />
          <div className="mt-6 space-y-3 border-t border-[#eee5d7] pt-5 text-left text-[11px] text-[#97876f]">
            <p className="flex items-center gap-2 break-all">
              <LuMail size={15} />
              {form.email}
            </p>
            <p className="flex items-center gap-2">
              <LuMapPin size={15} />
              {form.city || 'City not added'}
            </p>
          </div>
        </Panel>
        <Panel>
          <h2 className={`${panelTitle}  flex items-center gap-2`}>
            <LuUserRound size={20} />
            Personal details
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <Field
                label="Full name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <Field label="Email address" type="email" required value={form.email} readOnly />
              <Field
                label="Phone number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <Field
                label="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
              <Field
                label="Profile title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <Field label="Workspace" value="AB Collections" readOnly />
            </div>
            <div className="mt-6 rounded-[17px] border border-[#eee0c8] bg-[#fcf6ea] p-4">
              <Toggle
                label="Show workspace notification indicators"
                checked={form.notifications}
                onChange={(notifications) => setForm({ ...form, notifications })}
              />
              <p className="text-[10px] leading-5 text-[#9b886a]">
                Keep new orders and low-stock products within view.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                onClick={() =>
                  setForm({
                    ...state.profile,
                    name: profile.name,
                    email: profile.email,
                    phone: profile.phone,
                    city: profile.city,
                    avatar: profile.avatar || '',
                  })
                }
              >
                Reset changes
              </Button>
              <Button variant="gold" type="submit" loading={profileloading}>
                Save profile
              </Button>
            </div>
          </form>
        </Panel>
      </div>
      <div className="mt-5 max-w-xl">
        <PasswordSettings />
      </div>
    </>
  );
}
