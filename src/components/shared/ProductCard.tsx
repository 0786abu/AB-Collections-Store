"use client";
import {
  TouchEvent,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  LuHeart,
  LuShoppingBag,
  LuCheck,
  LuPlus,
  LuX,
  LuLoaderCircle,
} from "react-icons/lu";
import type { Product } from "@/types";
import { money, salePercent } from "@/lib/money";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { AddToCart } from "@/redux/actions/cartActions";
import { ToggleWishlist } from "@/redux/actions/accountActions";
import { ToggleBundleItem } from "@/redux/actions/bundleActions";
import IconButton from "../ui/IconButton";
import Button from "../ui/Button";
import EditorialCard from "./product-cards/EditorialCard";
import CurvedCardGallery from "./product-cards/CurvedCardGallery";
type ProductCardProps = {
  product: Product;
  design?: "default" | "sculpted" | "new-arrival" | "best-seller" | "premium" | "curved";
  mode?: "default" | "bundle" | "wishlist";
  selected?: boolean;
  selecting?: boolean;
  onSelect?: () => void;
  horizontal?: boolean;
  badge?: string;
};
const imageFade: CSSProperties = {
  WebkitMaskImage:
    "linear-gradient(90deg, transparent 0%, #000 5%, #000 95%, transparent 100%), linear-gradient(180deg, transparent 0%, #000 4%, #000 88%, transparent 100%)",
  maskImage:
    "linear-gradient(90deg, transparent 0%, #000 5%, #000 95%, transparent 100%), linear-gradient(180deg, transparent 0%, #000 4%, #000 88%, transparent 100%)",
  WebkitMaskComposite: "source-in",
  maskComposite: "intersect",
};
export default function ProductCard({
  product: p,
  design = "default",
  mode = "default",
  selected = false,
  selecting = false,
  onSelect,
  horizontal = false,
  badge,
}: ProductCardProps) {
  const dispatch = useAppDispatch();
  const ready = useAppSelector((s) => s.ui.hydrated);
  const saved = useAppSelector((s) => s.account.wishlist.includes(p.id));
  const bundleSelected = useAppSelector((s) =>
    s.bundle.selectedIds.includes(p.id),
  );
  // Loading belongs to this card, not the entire product grid.
  const [isAdding, setIsAdding] = useState(false);
  const addingRef = useRef(false);
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const [curvedImageIndex, setCurvedImageIndex] = useState(0);

useEffect(() => {
  setCurvedImageIndex(0);
}, [p.id]);
const imageSwipe = useRef<{
  x: number;
  y: number;
  identifier: number;
} | null>(null);

const blockImageClickUntil = useRef(0);

function handleImageTouchStart(event: TouchEvent<HTMLDivElement>) {
  imageSwipe.current = null;

  if (event.touches.length !== 1) return;

  const touch = event.touches[0];

  imageSwipe.current = {
    x: touch.clientX,
    y: touch.clientY,
    identifier: touch.identifier,
  };
}

function handleImageTouchMove(event: TouchEvent<HTMLDivElement>) {
  if (event.touches.length !== 1) {
    imageSwipe.current = null;
  }
}

function handleImageTouchEnd(event: TouchEvent<HTMLDivElement>) {
  const start = imageSwipe.current;
  imageSwipe.current = null;

  if (!start || event.touches.length > 0) return;

  const touch = Array.from(event.changedTouches).find(
    (item) => item.identifier === start.identifier,
  );

  if (!touch) return;

  const distanceX = touch.clientX - start.x;
  const distanceY = touch.clientY - start.y;

  const horizontalDistance = Math.abs(distanceX);
  const verticalDistance = Math.abs(distanceY);

  // Allow normal vertical page scrolling.
  if (
    horizontalDistance < 12 ||
    horizontalDistance <= verticalDistance * 1.2
  ) {
    return;
  }

  // Prevent the product link from opening after a swipe.
  blockImageClickUntil.current = Date.now() + 500;

  if (horizontalDistance < 35 || p.images.length < 2) return;

  setCurvedImageIndex((current) => {
    const direction = distanceX < 0 ? 1 : -1;

    return (
      (current + direction + p.images.length) % p.images.length
    );
  });
}
  const wished = ready && saved;
  const sale = salePercent(p.price, p.originalPrice);
  const isSelected = mode === "bundle" ? bundleSelected : selected;
  const cartDisabled = !ready || isAdding || p.stock <= 0;
  const wishlistLabel = wished
    ? `Remove ${p.name} from wishlist`
    : `Save ${p.name} to wishlist`;
  function handleWishlist(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!ready) return;
    dispatch(ToggleWishlist(p.id));
  }
  function handleBundle(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!ready) return;
    dispatch(ToggleBundleItem(p.id));
  }
  async function handleAddToCart(
    event: MouseEvent<HTMLButtonElement>,
    quantity = 1,
  ) {
    event.preventDefault();
    event.stopPropagation();
    if (!ready || addingRef.current || p.stock <= 0) return;
    // Ref prevents duplicate clicks before React rerenders.
    addingRef.current = true;
    setIsAdding(true);
    try {
      await dispatch(AddToCart(p.id, quantity));
    } catch {
      toast.error("Could not add this product. Please try again.");
    } finally {
      addingRef.current = false;
      if (mountedRef.current) {
        setIsAdding(false);
      }
    }
  }
  const wishlistIcon =
    mode === "wishlist" ? (
      <LuX size={16} aria-hidden="true" />
    ) : (
      <LuHeart
        size={16}
        aria-hidden="true"
        style={{
          fill: wished ? "currentColor" : "none",
        }}
        strokeWidth={wished ? 1.8 : 1.6}
      />
    );
  const cartIcon = isAdding ? (
    <LuLoaderCircle
      size={19}
      aria-hidden="true"
      className="animate-spin motion-reduce:animate-none"
    />
  ) : (
    <LuShoppingBag size={19} strokeWidth={1.6} aria-hidden="true" />
  );
  if (
    design === "new-arrival" ||
    design === "best-seller" ||
    design === "premium"
  ) {
    return (
      <EditorialCard
        key={`${p.id}-${design}`}
        product={p}
        design={design}
        mode={mode}
        badge={badge}
        selected={isSelected}
        selecting={mode === "wishlist" && selecting}
        onSelect={onSelect}
        wished={wished}
        wishlistLabel={wishlistLabel}
        wishlistIcon={wishlistIcon}
        onWishlist={handleWishlist}
        ready={ready}
        adding={isAdding}
        disabled={cartDisabled}
        onAdd={handleAddToCart}
        onBundle={handleBundle}
        bundleSelected={bundleSelected}
      />
    );
  }
 if (design === 'curved') {
  const isBundle = mode === 'bundle';

  const actionDisabled = isBundle
    ? !ready ||
      (!bundleSelected && (p.stock <= 0 || !p.bundleEligible))
    : cartDisabled;

  const actionLabel = isBundle
    ? `${bundleSelected ? 'Remove' : 'Add'} ${p.name} ${
        bundleSelected ? 'from' : 'to'
      } bundle`
    : p.stock <= 0
      ? `${p.name} is out of stock`
      : `${isAdding ? 'Adding' : 'Add'} ${p.name} to bag`;

  const featureText = p.tags.slice(0, 2).join(' · ');

  return (
    <article
      className={`
        group relative isolate flex h-full min-w-0 flex-col
        overflow-hidden rounded-[22px] border bg-white
        [container-type:inline-size]
        shadow-[0_6px_20px_rgba(76,60,36,0.07)]
        transition-[border-color,box-shadow,transform] duration-300
        hover:border-[#bfa47a]
        hover:shadow-[0_12px_28px_rgba(76,60,36,0.12)]
        motion-safe:md:hover:-translate-y-1
        motion-reduce:transition-none
        ${
          isSelected
            ? 'border-[#b38b4d] ring-2 ring-[#b38b4d]/20'
            : 'border-[#d9cbb7]'
        }
      `}
    >
      {/* Product image and swipe area */}
      <div className="relative aspect-[1/1.12] shrink-0">
        <CurvedCardGallery
  key={p.id}
  product={p}
  fade={imageFade}
/>

        {/* Editorial label */}
        <div
          className="
            pointer-events-none absolute left-[5.5%] top-[6%]
            z-10 max-w-[63%] border-l-2 border-[#b69a70]
            pl-[2.8cqw]
            text-[clamp(8px,3cqw,11px)]
            font-semibold uppercase leading-[1.45]
            tracking-[0.15em] text-[#aa8960]
          "
        >
          {badge || (
            <>
              The
              <br />
              daily edit
            </>
          )}
        </div>

        {/* Existing wishlist handler */}
        <button
          type="button"
          onClick={handleWishlist}
          disabled={!ready}
          aria-label={wishlistLabel}
          aria-pressed={wished}
          title={wishlistLabel}
          className={`
            absolute right-[4%] top-[4%] z-20
            grid size-[11cqw] min-h-8 min-w-8
            place-items-center rounded-full
            transition-[color,background-color,transform]
            duration-200
            hover:bg-white/70 active:scale-95
            disabled:cursor-not-allowed disabled:opacity-50
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#b38b4d]
            motion-reduce:transform-none
            motion-reduce:transition-none
            [&>svg]:size-[clamp(17px,6cqw,23px)]
            ${wished ? 'text-[#ad7f38]' : 'text-[#625d55]'}
          `}
        >
          {wishlistIcon}
        </button>

        {/* Existing wishlist bulk selection */}
        {mode === 'wishlist' && selecting && (
          <input
            type="checkbox"
            aria-label={`Select ${p.name}`}
            checked={selected}
            onChange={onSelect}
            onClick={(event) => event.stopPropagation()}
            className="
              absolute left-[6%] top-[23%] z-20
              size-4 cursor-pointer accent-[#b38b4d]
            "
          />
        )}

        {/* Image navigation dots */}
        <div
          role="group"
          aria-label={`${p.name} images`}
          className="
            absolute bottom-[3%] left-[44%] z-10
            flex -translate-x-1/2 items-center
          "
        >
          {p.images.map((image, imageIndex) => (
            <button
              key={`${image}-${imageIndex}`}
              type="button"
              onClick={() => setCurvedImageIndex(imageIndex)}
              aria-label={`Show ${p.name} image ${imageIndex + 1}`}
              aria-pressed={curvedImageIndex === imageIndex}
              className="
                grid h-7 w-[5.5cqw] min-w-4
                place-items-center rounded-full
                focus-visible:outline-2
                focus-visible:outline-[#b38b4d]
              "
            >
              <span
                className={`
                  block size-[1.7cqw] min-h-[4px] min-w-[4px]
                  max-h-[7px] max-w-[7px] rounded-full
                  transition-colors duration-200
                  ${
                    curvedImageIndex === imageIndex
                      ? 'bg-[#b38b4d]'
                      : 'bg-[#d7d0c6]'
                  }
                `}
              />
            </button>
          ))}
        </div>

        {/* Existing cart / bundle action */}
        <button
          type="button"
          onClick={isBundle ? handleBundle : handleAddToCart}
          disabled={actionDisabled}
          aria-label={actionLabel}
          title={actionLabel}
          aria-busy={!isBundle && isAdding}
          aria-pressed={isBundle ? bundleSelected : undefined}
          className="
            absolute bottom-[2%] right-[4%] z-20
            grid size-[15cqw] min-h-9 min-w-9
            max-h-[58px] max-w-[58px]
            place-items-center rounded-full
            border border-[#d5bc8b]
            bg-[linear-gradient(145deg,#dfc99e_0%,#b89a60_48%,#85672e_100%)]
            text-white
            ring-[5px] ring-white
            shadow-[0_5px_12px_rgba(130,98,44,0.20),inset_0_1px_2px_rgba(255,255,255,0.45)]
            transition-[transform,box-shadow] duration-200
            hover:shadow-[0_7px_16px_rgba(130,98,44,0.28)]
            active:scale-95
            disabled:cursor-not-allowed disabled:opacity-50
            focus-visible:outline-2
            focus-visible:outline-offset-[6px]
            focus-visible:outline-[#a77d37]
            motion-reduce:transform-none
            motion-reduce:transition-none
            [&>svg]:size-[clamp(17px,6.5cqw,25px)]
          "
        >
          {isBundle ? (
            bundleSelected ? (
              <LuCheck aria-hidden="true" />
            ) : (
              <LuPlus aria-hidden="true" />
            )
          ) : (
            cartIcon
          )}
        </button>
      </div>

      {/* Product details */}
      <div className="flex flex-1 flex-col px-[5.5cqw] pb-[3cqw] pt-[5cqw]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="
              text-[clamp(8px,3cqw,11px)]
              font-semibold uppercase tracking-[0.14em]
              text-[#918b82]
            "
          >
            {p.brand}
          </span>

          {p.condition === 'Pre-owned' && (
            <span
              className="
                rounded-full bg-[#f7f0e4]
                px-[2cqw] py-[0.8cqw]
                text-[clamp(7px,2.5cqw,9px)]
                font-medium text-[#997340]
              "
            >
              Pre-owned
            </span>
          )}
        </div>

        <Link
          href={`/product/${p.slug}`}
          className="
            mt-[2cqw] block
            text-[clamp(14px,6.3cqw,24px)]
            font-extrabold leading-[1.15]
            tracking-[-0.035em] text-[#191917]
            transition-colors hover:text-[#997137]
            focus-visible:outline-2
            focus-visible:outline-[#b38b4d]
          "
        >
          <span className="line-clamp-2">{p.name}</span>
        </Link>

        {featureText && (
          <p
            className="
              mt-[2cqw] line-clamp-2
              text-[clamp(9px,3.5cqw,13px)]
              leading-relaxed text-[#918b83]
            "
          >
            {featureText}
          </p>
        )}

        {/* Soft inset price bar */}
        <div className="mt-auto pt-[4cqw]">
          <div
            className="
              -mx-[2.5cqw] flex min-w-0 flex-wrap
              items-center justify-between
              gap-x-[2cqw] gap-y-2
              rounded-[4.5cqw] border border-white
              bg-[linear-gradient(135deg,#f8f6f2,#f2eee8)]
              px-[3cqw] py-[3cqw]
              shadow-[inset_0_1px_2px_rgba(255,255,255,0.9)]
            "
          >
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-[2cqw] gap-y-1">
              <strong
                className="
                  whitespace-nowrap
                  text-[clamp(14px,6cqw,24px)]
                  font-extrabold leading-tight
                  tracking-[-0.04em] text-[#191917]
                "
              >
                {money(p.price)}
              </strong>

              {sale > 0 && (
                <span
                  className="
                    whitespace-nowrap
                    text-[clamp(8px,3.2cqw,12px)]
                    font-medium text-[#969087] line-through
                  "
                >
                  {money(p.originalPrice!)}
                </span>
              )}
            </div>

            {sale > 0 && !isBundle && (
              <span
                className="
                  shrink-0 rounded-full
                  bg-[#f8e9cc] px-[2.6cqw] py-[1.5cqw]
                  text-[clamp(8px,3cqw,12px)]
                  font-bold leading-none text-[#936b28]
                "
              >
                −{sale}%
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
  if (design === "sculpted") {
    const displayName = p.name
      .toLowerCase()
      .startsWith(`${p.brand.toLowerCase()} `)
      ? p.name.slice(p.brand.length).trim()
      : p.name;
    const specs = (
      p.specs["Ports"] ? p.specs["Ports"].split(/\s*\+\s*/) : p.tags
    ).slice(0, 2);
    const isBundle = mode === "bundle";
    const actionLabel = isBundle
      ? `${bundleSelected ? "Remove" : "Add"} ${p.name} ${
          bundleSelected ? "from" : "to"
        } bundle`
      : isAdding
        ? `Adding ${p.name} to bag`
        : `Add ${p.name} to bag`;
    return (
      <article
        className={`
          group relative isolate min-w-0 overflow-hidden
          rounded-[20px] border bg-[#f8f5f0]
          [container-type:inline-size]
          shadow-[6px_8px_22px_rgba(92,72,43,0.11),inset_0_0_0_2px_rgba(255,255,255,0.85)]
          transition-[transform,box-shadow,border-color] duration-300
          md:hover:-translate-y-1
          hover:shadow-[8px_14px_28px_rgba(92,72,43,0.17)]
          motion-reduce:transform-none
          motion-reduce:transition-none
          ${horizontal ? "aspect-[5/3]" : "aspect-[3/5.25] sm:aspect-[3/5]"}
          ${
            isSelected
              ? "border-[#b88b47] ring-2 ring-[#b88b47]/20"
              : "border-[#e8e1d6]"
          }
        `}
      >
        {/* Product photograph */}
        <Link
          href={`/product/${p.slug}`}
          aria-label={`View ${p.name}`}
          className={`
            absolute z-0
            ${
              horizontal
                ? "inset-y-0 left-0 w-[48%]"
                : "inset-x-0 top-0 aspect-square"
            }
          `}
        >
          <Image
            src={p.images[0]}
            alt={p.name}
            fill
            quality={90}
            sizes={
              horizontal
                ? "(max-width:767px) 44vw, 240px"
                : "(max-width:767px) 46vw, (max-width:1023px) 30vw, 320px"
            }
            className="object-contain object-center"
            style={imageFade}
          />
        </Link>
        {/* Slanted content surface */}
        <div
          aria-hidden="true"
          className={`
            pointer-events-none absolute z-10
            border-t border-white/95
            bg-[linear-gradient(145deg,#fffefa_0%,#f6f2ec_72%,#ece4d9_100%)]
            shadow-[0_-8px_24px_rgba(255,255,255,0.55)]
            ${
              horizontal
                ? "inset-y-0 left-[45%] right-0"
                : "inset-x-0 top-[59%] h-[50%] origin-top-left skew-y-[7deg] rounded-tl-[8cqw]"
            }
          `}
        />
        {/* Discount ribbon */}
        {sale > 0 && !isBundle && (
          <div
            className="
              pointer-events-none absolute left-[3.5%] top-0 z-30
              h-[33cqw] max-h-[100px]
              w-[12.5cqw] max-w-[38px]
              drop-shadow-[2px_3px_3px_rgba(125,86,30,0.2)]
            "
          >
            <div
              className="
                flex size-full justify-center
                border-x border-white/40 pt-[5cqw]
                bg-[linear-gradient(120deg,#e5c88f_0%,#c5974f_55%,#a57129_100%)]
                [clip-path:polygon(0_0,100%_0,100%_82%,0_100%)]
              "
            >
              <span
                className="
                  h-fit rotate-180
                  text-[clamp(10px,5.3cqw,16px)]
                  font-extrabold leading-none text-white
                  [writing-mode:vertical-rl]
                "
              >
                −{sale}%
              </span>
            </div>
          </div>
        )}
        {(p.condition === "Pre-owned" || badge) && (
          <span
            className={`
              pointer-events-none absolute top-[3%] z-30
              max-w-[47%] rounded-full
              border border-white/90 bg-white/90
              px-[3cqw] py-[1.4cqw]
              text-[clamp(7px,2.8cqw,9px)]
              font-bold leading-tight text-[#8d6a38]
              backdrop-blur-md
              ${sale > 0 && !isBundle ? "left-[18cqw]" : "left-[4cqw]"}
            `}
          >
            {p.condition === "Pre-owned" ? "Pre-owned" : badge}
          </span>
        )}
        {/* Wishlist state comes directly from Redux */}
        <button
          type="button"
          title={wishlistLabel}
          aria-label={wishlistLabel}
          aria-pressed={wished}
          disabled={!ready}
          onClick={handleWishlist}
          className={`
            pointer-events-auto absolute
            right-[3.5%] top-[2.5%] z-50
            grid size-[clamp(28px,12cqw,38px)]
            place-items-center rounded-full border
            transition-[transform,background-color,color] duration-200
            hover:scale-105 active:scale-95
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#b58232]
            motion-reduce:transform-none
            motion-reduce:transition-none
            ${
              wished
                ? "border-[#e4cfac] bg-[#fff4e1] text-[#af7d32] shadow-[inset_2px_2px_5px_rgba(154,113,47,0.12),0_2px_8px_rgba(130,94,38,0.12)]"
                : "border-white bg-white/95 text-[#4e4942] shadow-[3px_4px_9px_rgba(92,73,46,0.15),-2px_-2px_6px_rgba(255,255,255,0.95)]"
            }
          `}
        >
          {wishlistIcon}
        </button>
        {mode === "wishlist" && selecting && (
          <input
            type="checkbox"
            aria-label={`Select ${p.name}`}
            checked={selected}
            onChange={onSelect}
            onClick={(event) => event.stopPropagation()}
            className="
              absolute right-[4%] top-[25%] z-50
              size-4 cursor-pointer accent-[#b58232]
            "
          />
        )}
        {/* Absolute product content */}
        <div
          className={`
            absolute z-20 flex min-w-0 flex-col
            ${
              horizontal
                ? "left-[50%] right-[5%] top-[12%] bottom-[34%]"
                : "inset-x-[7%] top-[62%] bottom-[17.5%]"
            }
          `}
        >
          <div
            className="
              truncate text-[clamp(7px,2.8cqw,9px)]
              font-bold uppercase leading-tight
              tracking-[0.22em] text-[#a87935]
            "
          >
            {p.brand}
            <span className="mx-[1.5cqw] text-[#bfa782]">/</span>
            {p.category}
          </div>
          <Link
            href={`/product/${p.slug}`}
            className="
              mt-[1.4cqw] block
              text-[clamp(14px,8cqw,25px)]!
              font-extrabold! leading-[1.06]!
              tracking-[-0.045em]!
              text-[#171411] transition-colors
              hover:text-[#996319]
            "
          >
            <span className="line-clamp-2">{displayName}</span>
          </Link>
          {specs.length > 0 && (
            <div className="mt-auto flex min-w-0 gap-[2.5cqw] pt-[1cqw]">
              {specs.map((spec) => (
                <span
                  key={spec}
                  className="
                    min-w-0 max-w-[49%] truncate
                    rounded-full border border-white
                    bg-[#fcfaf6] px-[4cqw] py-[1.6cqw]
                    text-[clamp(8px,3.4cqw,11px)]
                    font-semibold leading-none text-[#4a433a]
                    shadow-[3px_4px_7px_rgba(113,88,53,0.10),-3px_-3px_7px_rgba(255,255,255,0.95)]
                  "
                >
                  {spec}
                </span>
              ))}
            </div>
          )}
        </div>
        {/* Raised price bar */}
        <div
          className={`
            absolute z-30 flex items-center
            rounded-[5cqw] border-2 border-white bg-[#fffefa]
            shadow-[3px_5px_12px_rgba(107,83,47,0.13),-3px_-3px_8px_rgba(255,255,255,0.95)]
            ${
              horizontal
                ? "bottom-[5%] left-[49%] right-[3%] h-[23%]"
                : "inset-x-[3%] bottom-[2.5%] h-[11%]"
            }
          `}
        >
          <div
            className={`
              flex min-w-0 flex-wrap items-baseline
              gap-x-[2cqw] gap-y-1 pl-[3.5cqw]
              ${horizontal ? "pr-[16cqw]" : "pr-[23cqw]"}
            `}
          >
            <strong
              className="
                whitespace-nowrap text-[clamp(13px,7.8cqw,25px)]
                font-extrabold leading-none
                tracking-[-0.035em] text-[#995e09]
              "
            >
              {money(p.price)}
            </strong>
            {sale > 0 && (
              <span
                className="
                  whitespace-nowrap text-[clamp(7px,3.6cqw,11px)]
                  font-medium leading-none
                  text-[#8a8177] line-through
                "
              >
                {money(p.originalPrice!)}
              </span>
            )}
          </div>
          <button
            type="button"
            title={actionLabel}
            aria-label={actionLabel}
            aria-busy={!isBundle && isAdding}
            aria-pressed={isBundle ? bundleSelected : undefined}
            disabled={isBundle ? !ready : cartDisabled}
            onClick={isBundle ? handleBundle : handleAddToCart}
            className={`
              pointer-events-auto absolute
              right-[1.5%] top-1/2 z-40
              grid -translate-y-1/2 place-items-center
              rounded-full border-[3px] border-[#fffaf0]
              bg-[linear-gradient(135deg,#e0bd7f_0%,#c29448_48%,#a66e24_100%)]
              text-white
              shadow-[3px_4px_9px_rgba(137,93,30,0.23),inset_0_2px_3px_rgba(255,255,255,0.45)]
              transition-transform hover:scale-105 active:scale-95
              disabled:cursor-not-allowed disabled:opacity-60
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-[#b58232]
              motion-reduce:transform-none
              motion-reduce:transition-none
              ${
                horizontal
                  ? "size-[clamp(34px,13cqw,50px)]"
                  : "size-[clamp(34px,20cqw,50px)]"
              }
            `}
          >
            {isBundle ? (
              bundleSelected ? (
                <LuCheck size={19} />
              ) : (
                <LuPlus size={19} />
              )
            ) : (
              cartIcon
            )}
          </button>
        </div>
      </article>
    );
  }
  // Original default design with the corrected handlers.
  return (
    <article
      className={`product-card ${horizontal ? "horizontal" : ""} ${
        isSelected ? "selected" : ""
      } ${p.condition === "Pre-owned" ? "featured" : ""}`}
    >
      <div className="product-stage">
        <Link href={`/product/${p.slug}`} aria-label={`View ${p.name}`}>
          <Image
            src={p.images[0]}
            alt={p.name}
            fill
            quality={90}
            sizes={
              horizontal
                ? "180px"
                : "(max-width:767px) 46vw, (max-width:1023px) 30vw, 300px"
            }
          />
        </Link>
        {sale > 0 && mode !== "bundle" && (
          <span className="card-ribbon">−{sale}%</span>
        )}
        {(p.condition === "Pre-owned" || badge) && (
          <span
            className="card-badge"
            style={sale > 0 ? { left: 45 } : undefined}
          >
            {p.condition === "Pre-owned" ? "Pre-owned" : badge}
          </span>
        )}
        {mode === "bundle" && bundleSelected && (
          <span className="slot-number">
            <LuCheck size={14} />
          </span>
        )}
        <div className="card-heart">
          <IconButton
            small
            label={wishlistLabel}
            active={wished}
            aria-pressed={wished}
            disabled={!ready}
            onClick={handleWishlist}
          >
            {wishlistIcon}
          </IconButton>
        </div>
        {mode === "wishlist" && selecting && (
          <input
            type="checkbox"
            aria-label={`Select ${p.name}`}
            checked={selected}
            onChange={onSelect}
            onClick={(event) => event.stopPropagation()}
            className="checkbox absolute left-3 top-3 z-10"
          />
        )}
      </div>
      <div className="card-body">
        <div className="card-brand">{p.brand}</div>
        <Link href={`/product/${p.slug}`} className="card-name">
          {p.name}
        </Link>
        {!horizontal && mode === "default" && (
          <div className="card-tags mt-2 flex flex-wrap gap-1">
            {p.tags.slice(0, 2).map((tag) => (
              <span key={tag} className="pill px-2! py-1! text-[9px]!">
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="card-price-row mt-3 flex items-end justify-between gap-2">
          <div>
            <span className={`card-price ${sale ? "gold-text" : ""}`}>
              {money(p.price)}
            </span>
            {sale > 0 && (
              <span className="card-old ml-2">{money(p.originalPrice!)}</span>
            )}
          </div>
          {mode === "default" && (
            <IconButton
              label={
                isAdding ? `Adding ${p.name} to bag` : `Add ${p.name} to bag`
              }
              gold
              onClick={handleAddToCart}
              disabled={cartDisabled}
              aria-busy={isAdding}
            >
              {cartIcon}
            </IconButton>
          )}
        </div>
        {mode === "bundle" && (
          <Button
            variant={bundleSelected ? "light" : "gold"}
            className="card-bundle-button mt-3 w-full"
            onClick={handleBundle}
            disabled={!ready}
          >
            {bundleSelected ? (
              <>
                <LuCheck size={15} /> Selected
              </>
            ) : (
              <>
                <LuPlus size={15} /> Add to bundle
              </>
            )}
          </Button>
        )}
        {mode === "wishlist" && (
          <Button
            className="mt-3 w-full justify-between!"
            onClick={handleAddToCart}
            disabled={cartDisabled}
            aria-busy={isAdding}
          >
            {isAdding ? "Adding…" : "Add to bag"}
            <span className="icon-button gold small">{cartIcon}</span>
          </Button>
        )}
      </div>
    </article>
  );
}
