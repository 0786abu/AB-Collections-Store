"use client";

import { useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import {
  LuArrowLeft,
  LuArrowRight,
  LuExpand,
  LuImage,
} from "react-icons/lu";
import type { AdminProduct } from "../../lib/types";
import { cx } from "../../lib/utils";
import Modal from "../../ui/Modal";

export default function ProductDetailGallery({
  product,
}: {
  product: AdminProduct;
}) {
  const photos = product.images
    .map((src, slot) => ({ src, slot }))
    .filter((photo) => photo.src);

  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState(false);

  const start = useRef<{
    x: number;
    y: number;
    id: number;
  } | null>(null);

  const index = Math.min(
    selected,
    Math.max(0, photos.length - 1),
  );

  const current = photos[index];

  function move(direction: number) {
    if (photos.length > 1) {
      setSelected(
        (index + direction + photos.length) % photos.length,
      );
    }
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (
      !event.isPrimary ||
      (event.pointerType === "mouse" && event.button !== 0)
    ) {
      return;
    }

    start.current = {
      x: event.clientX,
      y: event.clientY,
      id: event.pointerId,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const first = start.current;
    start.current = null;

    if (!first || first.id !== event.pointerId) return;

    const dx = event.clientX - first.x;
    const dy = event.clientY - first.y;

    if (
      Math.abs(dx) >= 40 &&
      Math.abs(dx) > Math.abs(dy) * 1.5
    ) {
      move(dx < 0 ? 1 : -1);
    }
  }

  function frame(large = false) {
    return (
      <div
        className={cx(
          "relative overflow-hidden rounded-[22px] border border-[#eee7dc] bg-gradient-to-br from-[#fdfbf7] to-[#f4f0e7]",
          large
            ? "h-[min(64dvh,650px)]"
            : "h-[290px] sm:h-[350px] 2xl:h-[390px]",
        )}
      >
        <div
          role="group"
          aria-label="Product image gallery. Use the left and right arrow keys to change image."
          tabIndex={photos.length > 1 ? 0 : undefined}
          className="absolute inset-0 touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#b38b4d]"
          onPointerDown={startSwipe}
          onPointerUp={finishSwipe}
          onPointerCancel={() => {
            start.current = null;
          }}
          onKeyDown={(event) => {
            if (
              event.key === "ArrowRight" ||
              event.key === "ArrowLeft"
            ) {
              event.preventDefault();
              move(event.key === "ArrowRight" ? 1 : -1);
            }
          }}
        >
          {current ? (
            <Image
              src={current.src}
              alt={`${product.name}, image ${current.slot + 1}`}
              fill
              priority={!large && index === 0}
              quality={90}
              sizes={
                large
                  ? "(max-width:1023px) 90vw, 850px"
                  : "(max-width:767px) 90vw, (max-width:1279px) 45vw, 620px"
              }
              unoptimized={current.src.startsWith("data:")}
              draggable={false}
              className="pointer-events-none object-contain p-7 sm:p-9"
            />
          ) : (
            <div className="grid h-full place-content-center gap-3 text-center text-[#aa9674]">
              <LuImage
                size={38}
                strokeWidth={1.2}
                className="mx-auto"
              />
              <p className="text-xs">No product images yet</p>
            </div>
          )}
        </div>

        <span className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/80 bg-white/80 px-3 py-1.5 text-[9px] uppercase tracking-[0.15em] text-[#958364] backdrop-blur-sm">
          {current?.slot === 0
            ? "Cover image"
            : current
              ? `View ${current.slot + 1}`
              : "Product gallery"}
        </span>

        {!large && current && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label={`Expand image of ${product.name}`}
            className="absolute right-4 top-4 grid size-9 place-items-center rounded-full border border-white bg-white/90 text-[#9b7840] shadow-[2px_3px_8px_#87704d12]"
          >
            <LuExpand size={16} />
          </button>
        )}

        {photos.length > 1 && (
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Previous product image"
              onClick={() => move(-1)}
              className="grid size-9 place-items-center rounded-full border border-[#ede4d5] bg-white/90 text-[#9b7840] shadow-[2px_3px_8px_#87704d12]"
            >
              <LuArrowLeft size={15} />
            </button>

            <span
              aria-live="polite"
              aria-atomic="true"
              className="rounded-full bg-white/90 px-3 py-1.5 text-[10px] text-[#958364]"
            >
              {index + 1} / {photos.length}
            </span>

            <button
              type="button"
              aria-label="Next product image"
              onClick={() => move(1)}
              className="grid size-9 place-items-center rounded-full border border-[#ede4d5] bg-white/90 text-[#9b7840] shadow-[2px_3px_8px_#87704d12]"
            >
              <LuArrowRight size={15} />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-w-0">
      {frame()}

      {!!photos.length && (
        <div
          className="mt-3 grid grid-cols-5 gap-2"
          aria-label="Choose product image"
        >
          {photos.map(({ src, slot }, i) => (
            <button
              key={slot}
              type="button"
              onClick={() => setSelected(i)}
              aria-label={`Show image ${slot + 1} of ${product.name}`}
              aria-pressed={index === i}
              className={cx(
                "relative aspect-square min-w-0 overflow-hidden rounded-[13px] border bg-[#fcfaf6] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b38b4d]",
                index === i
                  ? "border-[#bd995d] shadow-[0_3px_8px_#a9843f12]"
                  : "border-[#eee7db] hover:border-[#d6bd93]",
              )}
            >
              <Image
                src={src}
                alt=""
                fill
                quality={90}
                unoptimized={src.startsWith("data:")}
                sizes="(max-width:767px) 16vw, 100px"
                draggable={false}
                className="object-contain p-1.5"
              />

              {index === i && (
                <span className="absolute inset-x-3 bottom-1.5 h-0.5 rounded-full bg-[#b38b4d]" />
              )}
            </button>
          ))}
        </div>
      )}

      <Modal
        open={expanded}
        onClose={() => setExpanded(false)}
        title={product.name}
        wide
      >
        {frame(true)}
      </Modal>
    </div>
  );
}