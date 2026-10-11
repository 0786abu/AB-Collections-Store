'use client';
import Image from 'next/image';
import { useState } from 'react';
import { LuZoomIn, LuArrowLeft, LuArrowRight } from 'react-icons/lu';
import type { Product } from '@/types';
import Overlay from '../ui/Overlay';
import IconButton from '../ui/IconButton';
export default function ProductGallery({ product: p }: { product: Product }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  return (
    <>
      <div className="flex flex-col-reverse md:flex-row gap-3">
        <div className="grid grid-cols-5 md:flex md:flex-col gap-2 md:w-[75px] shrink-0">
          {p.images.map((image, i) => (
            <button
              key={image}
              onClick={() => setIndex(i)}
              className={`relative aspect-square rounded-xl overflow-hidden p-1 border-2 ${i === index ? 'border-[#b38b4d] shadow-md' : 'border-white shadow-sm'}`}
              aria-label={`Show view ${i + 1} of ${p.name}`}
              aria-pressed={index === i}
            >
              <Image
                src={image}
                alt={`${p.name}, view ${i + 1}`}
                fill
                sizes="80px"
                className="object-cover"
                quality={90}
              />
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-0 aspect-square rounded-2xl overflow-hidden bg-pearl">
          <Image
            src={p.images[index]}
            alt={`${p.name}, gallery view ${index + 1}`}
            fill
            priority
            sizes="(max-width:767px) 100vw, (max-width:1023px) 48vw, 600px"
            quality={95}
            className="object-cover"
          />
          <IconButton
            label="Enlarge product image"
            className="absolute! right-4 bottom-4"
            onClick={() => setZoom(true)}
          >
            <LuZoomIn size={19} />
          </IconButton>
        </div>
      </div>
      <Overlay open={zoom} onClose={() => setZoom(false)} title={p.name}>
        <div className="relative aspect-square overflow-hidden rounded-2xl">
          <Image
            src={p.images[index]}
            alt={`${p.name}, enlarged view ${index + 1}`}
            fill
            sizes="550px"
            className="object-contain"
            quality={95}
          />
        </div>
        <div className="flex items-center justify-center gap-4 mt-4">
          <IconButton label="Previous image" onClick={() => setIndex((i) => (i + 4) % 5)}>
            <LuArrowLeft />
          </IconButton>
          <span className="muted text-xs">{index + 1} / 5</span>
          <IconButton label="Next image" onClick={() => setIndex((i) => (i + 1) % 5)}>
            <LuArrowRight />
          </IconButton>
        </div>
      </Overlay>
    </>
  );
}
