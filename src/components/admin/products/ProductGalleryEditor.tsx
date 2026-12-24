'use client';
import { useRef, useState } from 'react';
import { LuUpload, LuChevronLeft, LuChevronRight, LuX } from 'react-icons/lu';
import toast from 'react-hot-toast';
import type { AdminProduct } from '../lib/types';
import Panel, { panelTitle } from '../ui/Panel';
import ProductThumb from '../ui/ProductThumb';
import Button from '../ui/Button';
import { Badge } from '../ui/Badge';
export default function ProductGalleryEditor({
  images,
  onChange,
  onFilesSelected,
}: {
  onFilesSelected: (files: File[], slot: number) => void;
  images: AdminProduct['images'];
  onChange: (images: AdminProduct['images']) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [slot, setSlot] = useState(0);
  const move = (index: number, next: number) => {
    if (next < 0 || next > 4) return;
    const copy = [...images] as AdminProduct['images'];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    onChange(copy);
  };
  return (
    <Panel>
      <div className="mb-4 flex flex-wrap justify-between gap-3">
        <h2 className={panelTitle}>
          Product gallery <span className="text-[11px] font-normal text-[#948978]">· 5 images</span>
        </h2>
        <Button
          small
          loading={loading}
          onClick={() => {
            setSlot(
              Math.max(
                0,
                images.findIndex((src) => !src),
              ),
            );
            input.current?.click();
          }}
        >
          <LuUpload size={14} />
          Upload images
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        className="hidden"
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []).slice(0, 5 - slot);
          if (!files.length) return;
          setLoading(true);
          try {
            if (
              files.some(
                (file) =>
                  file.size > 5 * 1024 * 1024 ||
                  !['image/jpeg', 'image/png', 'image/webp'].includes(file.type),
              )
            )
              throw new Error('Use JPG, PNG or WebP images up to 5 MB each.');
            onFilesSelected(files, slot);
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Image upload failed.');
          } finally {
            setLoading(false);
            e.target.value = '';
          }
        }}
      />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {images.map((src, i) => (
          <div key={i} className="relative min-w-0 rounded-[14px] border border-[#e9dfce] p-1">
            <ProductThumb src={src} className="aspect-square h-auto w-full" />
            <div className="absolute left-2 top-2">
              <Badge>{i === 0 ? 'Cover' : i + 1}</Badge>
            </div>
            {src && (
              <button
                type="button"
                aria-label={`Remove image ${i + 1}`}
                onClick={() => {
                  const copy = [...images] as AdminProduct['images'];
                  copy[i] = '';
                  onChange(copy);
                }}
                className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-white/90 text-[#9b835e]"
              >
                <LuX size={12} />
              </button>
            )}
            <div className="mt-1 flex items-center justify-between">
              <button
                type="button"
                disabled={i === 0}
                aria-label={`Move image ${i + 1} left`}
                onClick={() => move(i, i - 1)}
                className="grid size-6 place-items-center text-[#a38553] disabled:opacity-30"
              >
                <LuChevronLeft size={12} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSlot(i);
                  input.current?.click();
                }}
                className="text-[#a38553]"
              >
                {src ? 'Replace' : 'Add'}
              </button>
              <button
                type="button"
                disabled={i === 4}
                aria-label={`Move image ${i + 1} right`}
                onClick={() => move(i, i + 1)}
                className="grid size-6 place-items-center text-[#a38553] disabled:opacity-30"
              >
                <LuChevronRight size={12} />
              </button>
            </div>
          </div>
        ))}
      </div>
      <p className="text-[10px] leading-5 text-[#968a77]">
        Add five views. The first image is the cover. JPG, PNG and WebP images are uploaded and
        optimized to WebP when you save the product.
      </p>
    </Panel>
  );
}
