import { randomUUID } from 'node:crypto';
import { getCloudinary } from '../config/cloudinary';

export async function uploadAvatarImage(image: Buffer, userId: string) {
  const cloudinary = getCloudinary();
  const publicId = `ab-collections/avatars/${userId}/${randomUUID()}`;

  return new Promise<{ url: string; publicId: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: 'image',
        allowed_formats: ['webp'],
        format: 'webp',
        overwrite: false,
        timeout: 15000,
      },
      (error, result) => {
        if (error) return reject(error);
        if (
          !result ||
          result.public_id !== publicId ||
          !result.secure_url?.startsWith('https://res.cloudinary.com/')
        ) {
          return reject(new Error('Invalid Cloudinary upload response'));
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.on('error', reject);
    stream.end(image);
  });
}

export async function deleteAvatarImage(publicId: string) {
  if (!/^ab-collections\/avatars\/[a-f\d]{24}\/[a-f\d-]{36}$/.test(publicId)) return;
  try {
    const options = {
      resource_type: 'image',
      invalidate: true,
      timeout: 5000,
    } as const;
    await getCloudinary().uploader.destroy(publicId, options);
  } catch {
    console.error('Cloudinary avatar cleanup failed');
  }
}
