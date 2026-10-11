'use client';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import Image from 'next/image';
import { LuCamera } from 'react-icons/lu';
import { UploadAvatar } from '@/redux/actions/authActions';
import { useCurrentUser } from '@/hooks/useCurrentUser';
export default function ProfileSummary() {
  const dispatch = useAppDispatch();
  const user = useCurrentUser();
  const uploading = useAppSelector((s) => s.auth.uploadloading);
  return (
    <section className="soft-panel p-6 text-center">
      <div className="relative mx-auto w-28 h-28 rounded-full bg-[#f1e4ce] flex items-center justify-center gold-text text-4xl font-bold overflow-hidden">
        {user.avatar ? (
          <Image
            src={user.avatar}
            width={112}
            height={112}
            alt={user.name}
            unoptimized
            className="w-full h-full object-cover"
          />
        ) : (
          user.name
            .split(' ')
            .map((x) => x[0])
            .slice(0, 2)
            .join('')
        )}
      </div>
      <h3 className="text-xl! mt-5">{user.name}</h3>
      <span className="pill tinted text-[10px]! mt-2">
        {user.id === 'sample-user' ? 'Sample account' : 'Your account'}
      </span>
      <p className="muted text-xs mt-2 mb-4">{user.email}</p>
      <label className="neu-button small cursor-pointer">
        <LuCamera size={15} />
        {uploading ? 'Uploading…' : 'Change photo'}
        <input
          type="file"
          className="sr-only"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) dispatch(UploadAvatar(file));
          }}
        />
      </label>
      <p className="muted text-[9px] mt-3">JPG, PNG or WebP. Up to 2 MB.</p>
    </section>
  );
}
