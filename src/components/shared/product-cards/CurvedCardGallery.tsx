'use client';

import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Product } from '@/types';

type Props = {
  product: Product;
  fade?: CSSProperties;
};

type DragState = {
  pointerId: number;
  x: number;
  y: number;
  scrollLeft: number;
  dragging: boolean;
};

const imageFade: CSSProperties = {
  maskImage:
    'linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%), linear-gradient(180deg, transparent 0%, #000 10%, #000 90%, transparent 100%)',
  WebkitMaskImage:
    'linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%), linear-gradient(180deg, transparent 0%, #000 10%, #000 90%, transparent 100%)',
  maskComposite: 'intersect',
  WebkitMaskComposite: 'source-in',
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
  maskSize: '100% 100%',
  WebkitMaskSize: '100% 100%',
};

export default function CurvedCardGallery({
  product: p,
  fade,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const blockClickUntil = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);

  function scrollToImage(index: number) {
  const track = trackRef.current;

  if (!track || !track.clientWidth) return;

  const target = Math.max(
    0,
    Math.min(p.images.length - 1, index),
  );

  const slide = track.children[target] as HTMLElement | undefined;

  if (!slide) return;

  setActiveIndex(target);

  track.scrollTo({
    left: slide.offsetLeft,
    behavior: window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
      ? 'auto'
      : 'smooth',
  });
}

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    // Mobile touch scrolling is handled directly by the browser.
    if (event.pointerType !== 'mouse' || event.button !== 0) {
      return;
    }

    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scrollLeft: event.currentTarget.scrollLeft,
      dragging: false,
    };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    if (event.buttons !== 1) {
      finishDrag(event);
      return;
    }

    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;

    if (!drag.dragging) {
      if (
        Math.abs(dx) < 6 ||
        Math.abs(dx) <= Math.abs(dy)
      ) {
        return;
      }

      drag.dragging = true;

      // Allow the image track to follow the mouse freely.
      event.currentTarget.style.scrollSnapType = 'none';
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    event.preventDefault();

    blockClickUntil.current = Date.now() + 500;
    event.currentTarget.scrollLeft = drag.scrollLeft - dx;
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;

    const track = event.currentTarget;

    if (track.hasPointerCapture(event.pointerId)) {
      track.releasePointerCapture(event.pointerId);
    }

    if (!drag.dragging) return;

    // A drag should not accidentally open the product.
    blockClickUntil.current = Date.now() + 500;

    const width = track.clientWidth;
    const dx = event.clientX - drag.x;

    let nextIndex = width
      ? Math.round(track.scrollLeft / width)
      : 0;

    if (width && Math.abs(dx) >= 35) {
      const startIndex = Math.round(drag.scrollLeft / width);

      if (nextIndex === startIndex) {
        nextIndex += dx < 0 ? 1 : -1;
      }
    }

    track.style.scrollSnapType = '';
    scrollToImage(nextIndex);
  }

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={`${p.name} images`}
      className="absolute inset-0"
    >
      {/* Curved image surface */}
      <div
        className="
          absolute inset-0 overflow-hidden
          rounded-bl-[7cqw] rounded-br-[34cqw]
          bg-[#f3f0ea]
        "
      >
        {/* Native horizontal slider */}
        <div
          ref={trackRef}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onLostPointerCapture={finishDrag}
         onScroll={(event) => {
  const track = event.currentTarget;
  const slides = Array.from(track.children) as HTMLElement[];

  if (!slides.length) return;

  // Find the slide nearest to the current scroll position.
  const nearestIndex = slides.reduce(
    (nearest, slide, index) => {
      const distance = Math.abs(
        slide.offsetLeft - track.scrollLeft,
      );

      const nearestDistance = Math.abs(
        slides[nearest].offsetLeft - track.scrollLeft,
      );

      return distance < nearestDistance ? index : nearest;
    },
    0,
  );

  setActiveIndex((current) =>
    current === nearestIndex ? current : nearestIndex,
  );
}}
          onClickCapture={(event) => {
            if (Date.now() < blockClickUntil.current) {
              event.preventDefault();
              event.stopPropagation();
            }
          }}
          className="
            absolute inset-x-[3%] bottom-[10%] top-[13%]
            flex overflow-x-auto overflow-y-hidden
            snap-x snap-mandatory overscroll-x-contain
            select-none cursor-grab active:cursor-grabbing
            [touch-action:pan-x_pan-y_pinch-zoom]
            [scrollbar-width:none]
            [&::-webkit-scrollbar]:hidden
          "
        >
          {p.images.map((src, index) => (
            <Link
              key={`${src}-${index}`}
              href={`/product/${p.slug}`}
              prefetch={false}
              draggable={false}
              aria-label={`View ${p.name}, image ${index + 1}`}
              className="
                relative block h-full w-full shrink-0
                snap-center
                focus-visible:outline-2
                focus-visible:outline-offset-[-4px]
                focus-visible:outline-[#b38b4d]
              "
            >
              <div className="absolute inset-0 grid place-items-center [container-type:size]">
  <div
    className="
      relative
      h-[min(100cqw,100cqh)]
      w-[min(100cqw,100cqh)]
    "
    style={fade}
  >
    <Image
      src={src}
      alt={`${p.name}, image ${index + 1}`}
      fill
      quality={90}
      draggable={false}
      sizes="
        (max-width:767px) 46vw,
        (max-width:1023px) 30vw,
        320px
      "
      className="
        pointer-events-none
        object-contain object-center
        transition-transform duration-500
        motion-safe:group-hover:scale-[1.035]
        motion-reduce:transition-none
      "
    />
  </div>
</div>
            </Link>
          ))}
        </div>
      </div>

      {/* Dots stay synchronized with scrolling */}
      <div
  role="group"
  aria-label="Choose product image"
  className="
    pointer-events-auto
    absolute bottom-[3%] left-[44%] z-50
    flex -translate-x-1/2 items-center
  "
>
  {p.images.map((src, index) => (
    <button
      key={`${src}-dot-${index}`}
      type="button"
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();

        scrollToImage(index);
      }}
      aria-label={`Show ${p.name} image ${index + 1}`}
      aria-pressed={activeIndex === index}
      className="
        pointer-events-auto
        grid h-8 w-[5.5cqw] min-w-5
        cursor-pointer place-items-center rounded-full
        focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-[#b38b4d]
      "
    >
      <span
        className={`
          pointer-events-none
          block size-[1.7cqw]
          min-h-[5px] min-w-[5px]
          max-h-[7px] max-w-[7px]
          rounded-full transition-colors duration-200
          ${
            activeIndex === index
              ? 'bg-[#b38b4d]'
              : 'bg-[#d7d0c6]'
          }
        `}
      />
    </button>
  ))}
</div>
    </div>
  );
}