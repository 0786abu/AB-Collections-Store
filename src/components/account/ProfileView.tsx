import Breadcrumbs from '../ui/Breadcrumbs';
import ProfileSummary from './ProfileSummary';
import ProfileDetailsForm from './ProfileDetailsForm';
import PasswordSettings from './PasswordSettings';
import NotificationSettings from './NotificationSettings';
export default function ProfileView() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Account', href: '/account' }, { label: 'My profile' }]} />
      <div className="page-heading">
        <h1 className="text-[38px]!">My profile.</h1>
        <p>Keep your account details up to date.</p>
      </div>
      <div className="grid md:grid-cols-[.8fr_2fr] gap-5">
        <ProfileSummary />
        <ProfileDetailsForm />
      </div>
      <div className="grid md:grid-cols-2 gap-5 mt-5">
        <PasswordSettings />
        <NotificationSettings />
      </div>
    </>
  );
}
