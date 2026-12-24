import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { getCloudinary } from '../config/cloudinary';

export async function uploadCategoryImage(file: File) {
  if (!file.size || file.size > 5 * 1024 * 1024)
    throw new Error('Each image must be between 1 byte and 5 MB.');
  const image = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 20_000_000,
    animated: false,
  });
  const metadata = await image.metadata();
  if (!['jpeg', 'png', 'webp'].includes(metadata.format || '') || (metadata.pages || 1) > 1)
    throw new Error('Use a JPG, PNG or WebP image.');
  const buffer = await image
    .rotate()
    .resize(2000, 2000, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();
  const publicId = `ab-collections/categories/${randomUUID()}`;
  return new Promise<{ url: string; publicId: string }>((resolve, reject) => {
    const stream = getCloudinary().uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: 'image',
        format: 'webp',
        overwrite: false,
        timeout: 20000,
      },
      (error, result) => {
        if (error || !result) return reject(error || new Error('Image upload failed.'));
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.on('error', reject);
    stream.end(buffer);
  });
}

export async function deleteCategoryImages(images: { publicId: string }[]) {
  for (const image of images) {
    if (!/^ab-collections\/categories\/[a-f0-9-]{36}$/.test(image.publicId)) continue;
    let removed = false;
    for (let attempt = 0; attempt < 2 && !removed; attempt++) {
      try {
        const options = { resource_type: 'image', invalidate: true, timeout: 5000 } as const;
        const result = await getCloudinary().uploader.destroy(image.publicId, options);
        removed = result.result === 'ok' || result.result === 'not found';
      } catch {}
    }
    if (!removed)
      console.error('Category image cleanup requires retry', { publicId: image.publicId });
  }
}
