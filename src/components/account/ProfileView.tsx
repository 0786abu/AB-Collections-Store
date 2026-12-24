'use client';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { GetProfile } from '@/redux/actions/authActions';
import Breadcrumbs from '../ui/Breadcrumbs';
import ProfileSummary from './ProfileSummary';
import ProfileDetailsForm from './ProfileDetailsForm';
import PasswordSettings from './PasswordSettings';
import NotificationSettings from './NotificationSettings';
export default function ProfileView() {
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
          <button
            className="text-link mt-4"
            disabled={profileloading}
            onClick={() => dispatch(GetProfile())}
          >
            Try again
          </button>
        )}
      </div>
    );
  return (
    <>
      <Breadcrumbs items={[{ label: 'Account', href: '/account' }, { label: 'My profile' }]} />
      <div className="page-heading">
        <h1 className="text-[38px]!">My profile.</h1>
        <p>Keep your account details up to date.</p>
      </div>
      <div className="grid md:grid-cols-[.8fr_2fr] gap-5">
        <ProfileSummary />
        <ProfileDetailsForm key={JSON.stringify(profile)} />
      </div>
      <div className="grid md:grid-cols-2 gap-5 mt-5">
        <PasswordSettings />
        <NotificationSettings />
      </div>
    </>
  );
}
