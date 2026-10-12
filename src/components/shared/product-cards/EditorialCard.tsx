"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  LuArrowLeft,
  LuArrowRight,
  LuCheck,
  LuExpand,
  LuLoaderCircle,
  LuMinus,
  LuPlus,
  LuShoppingBag,
  LuX,
  LuZap,
  LuCable,
  LuBatteryCharging,
} from "react-icons/lu";
import type { Product } from "@/types";
import { money, salePercent } from "@/lib/money";

type Props = {
  product: Product;
  design: "new-arrival" | "best-seller" | "premium";
  mode: "default" | "bundle" | "wishlist";
  badge?: string;
  selected: boolean;
  selecting: boolean;
  onSelect?: () => void;
  wished: boolean;
  wishlistLabel: string;
  wishlistIcon: ReactNode;
  onWishlist: (event: MouseEvent<HTMLButtonElement>) => void;
  ready: boolean;
  adding: boolean;
  disabled: boolean;
  onAdd: (
    event: MouseEvent<HTMLButtonElement>,
    quantity?: number,
  ) => Promise<void>;
  onBundle: (event: MouseEvent<HTMLButtonElement>) => void;
  bundleSelected: boolean;
};

// Intersect two masks so all four photo edges blend into the card.
const photoFade: CSSProperties = {
  maskImage:
    "linear-gradient(90deg,transparent,#000 5%,#000 95%,transparent),linear-gradient(180deg,transparent,#000 4%,#000 94%,transparent)",
  WebkitMaskImage:
    "linear-gradient(90deg,transparent,#000 5%,#000 95%,transparent),linear-gradient(180deg,transparent,#000 4%,#000 94%,transparent)",
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
};

const raised =
  "border border-white bg-[#fcfaf7] shadow-[3px_5px_12px_#79634420,-3px_-3px_9px_#ffffff,inset_0_1px_1px_#ffffff]";
const gold =
  "border border-[#edd3a8] bg-[linear-gradient(145deg,#e3c087_0%,#bc8b40_48%,#956019_100%)] text-white shadow-[0_3px_7px_#92672835,inset_0_2px_2px_#ffffff70]";
const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a57532]";
const interactive = `${focus} transition-transform duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none motion-reduce:transform-none`;
const small = "text-[clamp(8px,3cqw,12px)]";

function editorialLine(category: Product["category"]) {
  if (category === "Audio") return "Quiet, on your terms.";
  if (category === "Chargers" || category === "Power banks")
    return "Power, beautifully considered.";
  return "A little everyday upgrade.";
}

export default function EditorialCard(props: Props) {
  const {
    product: p,
    design,
    mode,
    badge,
    selected,
    selecting,
    onSelect,
    wished,
    wishlistLabel,
    wishlistIcon,
    onWishlist,
    ready,
    adding,
    disabled,
    onAdd,
    onBundle,
    bundleSelected,
  } = props;
  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  const images = p.images.filter(Boolean);
  const sale = salePercent(p.price, p.originalPrice);
  const isBundle = mode === "bundle";
  const safeQuantity = Math.min(quantity, Math.max(1, p.stock));
  const displayName = p.name
    .toLowerCase()
    .startsWith(`${p.brand.toLowerCase()} `)
    ? p.name.slice(p.brand.length + 1)
    : p.name;
  const finish = p.specs["Finish"] || p.specs["Color"] || p.specs["Colour"];
  const label = isBundle
    ? bundleSelected
      ? "Selected"
      : "Add to bundle"
    : p.stock <= 0
      ? "Sold out"
      : adding
        ? "Adding…"
        : "Add to bag";
  const actionDisabled = isBundle
    ? !ready || (!bundleSelected && (p.stock <= 0 || !p.bundleEligible))
    : disabled;
  const icon = isBundle ? (
    bundleSelected ? (
      <LuCheck />
    ) : (
      <LuPlus />
    )
  ) : adding ? (
    <LuLoaderCircle className="animate-spin motion-reduce:animate-none" />
  ) : (
    <LuShoppingBag />
  );
  const action = (event: MouseEvent<HTMLButtonElement>) => {
    if (isBundle) onBundle(event);
    else void onAdd(event, design === "premium" ? safeQuantity : 1);
  };

  const specs = [
    {
      value: p.specs["Total output"] || p.specs["Capacity"] || p.tags[0],
      label: p.specs["Total output"]
        ? "Output"
        : p.specs["Capacity"]
          ? "Capacity"
          : "Key feature",
      Icon: LuZap,
    },
    {
      value: p.specs["Ports"]
        ? String(p.specs["Ports"].split(/\s*\+\s*/).length)
        : p.tags[1],
      label: p.specs["Ports"] ? "Ports" : "Designed for you",
      Icon: LuCable,
    },
    {
      value: p.specs["Key detail"] || p.tags[2],
      label: "Everyday essential",
      Icon: LuBatteryCharging,
    },
  ].filter((spec) => Boolean(spec.value));

  function photo(className: string) {
    return (
      <Link
        href={`/product/${p.slug}`}
        aria-label={`View ${p.name}`}
        className={`relative block ${className} ${focus}`}
      >
        <Image
          key={images[imageIndex]}
          src={images[imageIndex]}
          alt={`${p.name}, view ${imageIndex + 1}`}
          fill
          quality={90}
          sizes="(max-width:767px) 46vw, (max-width:1023px) 30vw, 380px"
          className="object-contain object-center"
          style={photoFade}
        />
      </Link>
    );
  }

  function gallery2(vertical = false) {
    return (
      <div
        role="group"
        aria-label={`${p.name} photographs`}
        className={`${raised} relative z-10 flex ${vertical ? "w-[18%] flex-col rounded-[4cqw] p-[1.6cqw]" : "w-fit max-w-full items-center rounded-full p-[1.2cqw]"} gap-[1.4cqw]`}
      >
        {images.slice(0, 2).map((src, i) => (
          <button
            key={`${src}-${i}`}
            type="button"
            aria-label={`Show ${p.name} image ${i + 1}`}
            aria-pressed={imageIndex === i}
            onClick={() => setImageIndex(i)}
            className={`${interactive} relative shrink-0 overflow-hidden rounded-[2cqw] border-2 ${vertical ? "aspect-square w-full" : "size-[12cqw]"} ${imageIndex === i ? "border-[#b98a45]" : "border-white"}`}
          >
            <Image
              src={src}
              alt=""
              fill
              sizes="60px"
              className="object-contain"
            />
          </button>
        ))}
        {/* <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          aria-label={`Open all ${p.name} images`}
          className={`${interactive} grid shrink-0 place-items-center ${vertical ? "aspect-square w-full" : "size-[10cqw]"} rounded-[2cqw] text-[#8a672e]`}
        >
          <LuExpand className="size-[clamp(12px,5cqw,20px)]" />
        </button> */}
      </div>
    );
  }
  function gallery(vertical = false) {
    const count = vertical ? 2 : 4;
    return (
      <div
        role="group"
        aria-label={`${p.name} photographs`}
        className={`${raised} relative z-10 flex ${vertical ? "w-[18%] flex-col rounded-[4cqw] p-[1.6cqw]" : "w-fit max-w-full items-center rounded-full p-[1.2cqw]"} gap-[1.4cqw]`}
      >
        {images.slice(0, count).map((src, i) => (
          <button
            key={`${src}-${i}`}
            type="button"
            aria-label={`Show ${p.name} image ${i + 1}`}
            aria-pressed={imageIndex === i}
            onClick={() => setImageIndex(i)}
            className={`${interactive} relative shrink-0 overflow-hidden rounded-[2cqw] border-2 ${vertical ? "aspect-square w-full" : "size-[12cqw]"} ${imageIndex === i ? "border-[#b98a45]" : "border-white"}`}
          >
            <Image
              src={src}
              alt=""
              fill
              sizes="60px"
              className="object-contain"
            />
          </button>
        ))}
        {/* <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          aria-label={`Open all ${p.name} images`}
          className={`${interactive} grid shrink-0 place-items-center ${vertical ? "aspect-square w-full" : "size-[10cqw]"} rounded-[2cqw] text-[#8a672e]`}
        >
          <LuExpand className="size-[clamp(12px,5cqw,20px)]" />
        </button> */}
      </div>
    );
  }

  function price(large = false) {
    return (
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-[2cqw] gap-y-1">
        <strong
          className={`${large ? "text-[clamp(17px,8cqw,34px)]" : "text-[clamp(14px,6cqw,27px)]"} font-extrabold leading-tight tracking-[-0.045em] text-[#151412]`}
        >
          {money(p.price)}
        </strong>
        {sale > 0 && (
          <span
            className={`${small} whitespace-nowrap text-[#8c857c] line-through`}
          >
            {money(p.originalPrice!)}
          </span>
        )}
      </div>
    );
  }

  function buyButton(rail = false) {
    return (
      <button
        type="button"
        onClick={action}
        disabled={actionDisabled}
        aria-busy={!isBundle && adding}
        aria-pressed={isBundle ? bundleSelected : undefined}
        aria-label={
          isBundle
            ? `${bundleSelected ? "Remove" : "Add"} ${p.name} ${bundleSelected ? "from" : "to"} bundle`
            : `${adding ? "Adding" : "Add"} ${p.name} to bag`
        }
        className={`${interactive} ${rail ? `${raised} w-full justify-between rounded-[5cqw] p-[1cqw] pl-[5cqw] text-[#161412]` : `${gold} flex-1 justify-center rounded-full px-[3cqw] py-[3cqw]`} flex min-h-10 min-w-0 items-center gap-[2cqw] text-[clamp(10px,4cqw,17px)] font-bold`}
      >
        {!rail && (
          <span
            aria-hidden="true"
            className="shrink-0 text-[clamp(14px,6cqw,23px)]"
          >
            {icon}
          </span>
        )}
        <span>{label}</span>
        {rail && (
          <span
            aria-hidden="true"
            className={`${gold} grid size-[14cqw] min-h-8 min-w-8 shrink-0 place-items-center rounded-[4cqw] text-[clamp(16px,7cqw,28px)]`}
          >
            {icon}
          </span>
        )}
      </button>
    );
  }

  const heart = (
    <button
      type="button"
      onClick={onWishlist}
      disabled={!ready}
      aria-label={wishlistLabel}
      aria-pressed={wished}
      title={wishlistLabel}
      className={`${interactive} ${raised} absolute right-[4%] top-[3%] z-30 grid size-[11cqw] min-h-8 min-w-8 place-items-center rounded-full ${wished ? "text-[#ac792f]" : "text-[#211e19]"} [&>svg]:size-[5cqw] [&>svg]:min-h-4 [&>svg]:min-w-4`}
    >
      {wishlistIcon}
    </button>
  );

  return (
    <article
      data-card-design={design}
      className={`group relative isolate flex h-full min-w-0 flex-col overflow-hidden rounded-[24px] border bg-[#faf8f4] text-[#191713] [container-type:inline-size] shadow-[0_8px_25px_#6d553018,inset_0_0_0_3px_#ffffff] transition-[box-shadow,transform] duration-300 hover:shadow-[0_14px_32px_#6d553025] motion-safe:md:hover:-translate-y-1 motion-reduce:transition-none ${selected ? "border-[#b78a46] ring-2 ring-[#b78a46]/25" : "border-[#e6ded3]"}`}
    >
      {heart}
      {selecting && (
        <label
          className={`${raised} absolute left-[4%] top-[13%] z-30 flex items-center gap-1 rounded-full p-2 ${small}`}
        >
          <input
            type="checkbox"
            checked={selected}
            onChange={onSelect}
            aria-label={`Select ${p.name}`}
            className="size-4 accent-[#ae7f36]"
          />
          Select
        </label>
      )}

      {design === "new-arrival" && (
        <>
          <div className="relative">
            <span
              className={`${gold} absolute left-[4%] top-[5%] z-20 rounded-full px-[4cqw] py-[1.8cqw] text-[clamp(8px,3.1cqw,12px)] font-extrabold uppercase tracking-[0.1em]`}
            >
              {badge || "New arrival"}
            </span>
            {photo("aspect-[1/0.82] w-full")}
            <div className="absolute inset-x-[4%] top-[22%]">
              {gallery(true)}
            </div>
          </div>
          <div className="relative z-10 -mt-[3cqw] flex flex-1 flex-col rounded-t-[5cqw] border-t-2 border-[#c99e61] bg-[linear-gradient(135deg,#fffdf9ed,#f3eee6f2)] p-[5cqw] backdrop-blur-sm">
            <div className="mb-[2cqw] flex items-center gap-[2cqw] text-[3cqw] font-bold text-[#a77833]">
              <span>01</span>
              <span className="h-px w-[22cqw] bg-[#b68c51]" />
            </div>
            <p className="font-serif text-[clamp(13px,5cqw,23px)] leading-tight">
              {editorialLine(p.category)}
            </p>
            <Link
              href={`/product/${p.slug}`}
              className={`${focus} mt-[1.7cqw] line-clamp-2 text-[clamp(14px,6cqw,27px)] font-extrabold leading-[1.12] tracking-[-0.035em]`}
            >
              {displayName}
            </Link>
            <div className="my-[4cqw] flex flex-wrap items-center justify-between gap-[2cqw]">
              <div className="flex flex-wrap gap-[1.5cqw]">
                {p.tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className={`${raised} max-w-full rounded-full px-[2.5cqw] py-[1.5cqw] ${small}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
              {price()}
            </div>
            {p.condition === "Pre-owned" && (
              <span className={`mb-[3cqw] text-[#9f712e] ${small}`}>
                Pre-owned
              </span>
            )}
            <div className="mt-auto">{buyButton(true)}</div>
          </div>
        </>
      )}

      {design === "best-seller" && (
        <>
          <header className="px-[5cqw] pb-[2cqw] pt-[6cqw]">
            <div
              className={`mb-[3cqw] pr-[12cqw] font-semibold uppercase tracking-[0.18em] text-[#9a6b2b] ${small}`}
            >
              {p.brand}
              <span className="mx-2 text-[#b99d72]">/</span>
              {badge || "Best seller"}
            </div>
            <Link
              href={`/product/${p.slug}`}
              className={`${focus} block pr-[4cqw] text-[clamp(16px,7cqw,31px)] font-extrabold leading-[1.08] tracking-[-0.045em]`}
            >
              {displayName}
            </Link>
          </header>
          <div className="relative grid flex-1 grid-cols-[minmax(0,1fr)_22%] gap-[1cqw] px-[4cqw]">
            <div className="flex min-w-0 flex-col justify-center">
              {photo("aspect-[0.85] w-full")}
              <div className="-mt-[2cqw] pb-[4cqw]">{gallery()}</div>
            </div>
            <div className="relative flex flex-col justify-center gap-[4cqw] py-[3cqw] before:absolute before:inset-y-[8cqw] before:left-1/2 before:w-px before:bg-[#c39d60]">
              {specs.map(({ value, label: specLabel, Icon }, i) => (
                <div
                  key={i}
                  className={`${raised} relative flex min-h-[22cqw] flex-col items-center justify-center rounded-[3cqw] p-[2cqw] text-center`}
                >
                  <Icon className="mb-[2cqw] size-[6cqw] text-[#ab7c32]" />
                  <strong className="max-w-full wrap-break-word text-[clamp(10px,4.5cqw,19px)] font-extrabold leading-tight">
                    {value}
                  </strong>
                  <span className="mt-[1cqw] text-[clamp(7px,2.6cqw,10px)] leading-tight text-[#756d63]">
                    {specLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div
            className={`${raised} relative mx-[3cqw] mb-[3cqw] flex flex-wrap items-center gap-[3cqw] rounded-[4cqw] p-[4cqw] before:absolute before:-left-[2cqw] before:top-1/2 before:size-[4cqw] before:-translate-y-1/2 before:rounded-full before:bg-[#f1ece5] after:absolute after:-right-[2cqw] after:top-1/2 after:size-[4cqw] after:-translate-y-1/2 after:rounded-full after:bg-[#f1ece5]`}
          >
            <div className="min-w-0 flex-1">
              {price()}
              {sale > 0 && !isBundle && (
                <span
                  className={`mt-[1cqw] inline-block rounded-full bg-[#bd904a] px-[2cqw] py-[0.5cqw] font-bold text-white ${small}`}
                >
                  −{sale}%
                </span>
              )}
            </div>
            {buyButton()}
          </div>
        </>
      )}

      {design === "premium" && (
        <>
          <header className="px-[5cqw] pt-[6cqw]">
            <Link
              href={`/product/${p.slug}`}
              className={`${focus} block line-clamp-1! pr-[13cqw] text-[clamp(16px,6.6cqw,30px)] font-extrabold leading-[1.12] tracking-[-0.04em]`}
            >
              {p.name}
            </Link>
            <p
              className={`mt-[2cqw] font-semibold uppercase tracking-[0.3em] text-[#986a2c] ${small}`}
            >
              {badge || "Power, every day"}
            </p>
          </header>
          {photo("aspect-[1/0.74] w-full")}
          <div
            className={`${raised} relative z-10 mx-[4cqw] -mt-[3cqw] flex items-center justify-between gap-[3cqw] rounded-full p-[2cqw] pl-[4cqw]`}
          >
            <span
              className={`font-semibold uppercase tracking-[0.2em] text-[#9b6e2d] ${small}`}
            >
              {finish ? "Finish" : "Explore"}
            </span>
            {finish ? (
              <span
                className={`${raised} flex-1 rounded-full px-[4cqw] py-[2cqw] text-center font-bold ${small}`}
              >
                {finish}
              </span>
            ) : (
                gallery()
            )}
          </div>
          <div className="relative mt-[3cqw] flex flex-1 flex-col rounded-tl-[6cqw] rounded-tr-[3cqw] border-t border-white bg-[linear-gradient(140deg,#fffdf9,#f0e9df)] px-[4cqw] pb-[3cqw] pt-[4cqw]">
            <div className="mb-[2cqw] flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-full border border-[#b68c4d] px-[3cqw] py-[0.8cqw] font-semibold text-[#946727] ${small}`}
              >
                {p.condition === "Pre-owned"
                  ? "Pre-owned"
                  : "Premium collection"}
              </span>
              {finish && (
                <span className={`${small} text-[#787064]`}>
                  Selected: {finish}
                </span>
              )}
            </div>
            <p
              className={`mb-[2cqw] line-clamp-2 tracking-[0.08em] text-[#72685a] ${small}`}
            >
              {p.specs["Design"] || p.tags.slice(0, 2).join(" · ")}
            </p>
            {price(true)}
            <div className="mt-auto pt-[3cqw]">
              <div
                className={`${raised} flex flex-wrap items-center gap-[2cqw] rounded-[5cqw] p-[1.5cqw]`}
              >
                {!isBundle && (
                  <div
                    role="group"
                    aria-label={`Quantity for ${p.name}`}
                    className={`${raised} flex shrink-0 items-center rounded-full py-[1cqw]`}
                  >
                    <button
                      type="button"
                      disabled={disabled || safeQuantity <= 1}
                      onClick={() => setQuantity(safeQuantity - 1)}
                      aria-label={`Decrease quantity of ${p.name}`}
                      className={`${interactive} grid size-[9cqw] min-h-8 min-w-7 place-items-center`}
                    >
                      <LuMinus size={14} />
                    </button>
                    <output
                      aria-live="polite"
                      className="min-w-[5cqw] border-x border-[#e6ddd0] px-[1cqw] text-center text-[clamp(11px,4cqw,17px)] font-bold"
                    >
                      {safeQuantity}
                    </output>
                    <button
                      type="button"
                      disabled={disabled || safeQuantity >= p.stock}
                      onClick={() => setQuantity(safeQuantity + 1)}
                      aria-label={`Increase quantity of ${p.name}`}
                      className={`${interactive} grid size-[9cqw] min-h-8 min-w-7 place-items-center`}
                    >
                      <LuPlus size={14} />
                    </button>
                  </div>
                )}
                {buyButton()}
              </div>
            </div>
          </div>
        </>
      )}

      <dialog
        ref={dialog}
        aria-label={`${p.name} image gallery`}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        className="fixed inset-0 m-auto w-[min(92vw,760px)] max-w-none rounded-3xl border border-[#e6ded3] bg-[#faf8f4] p-4 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <span className="text-sm font-bold">{p.name}</span>
          <button
            type="button"
            autoFocus
            onClick={() => dialog.current?.close()}
            aria-label="Close gallery"
            className={`${interactive} ${raised} grid size-10 shrink-0 place-items-center rounded-full`}
          >
            <LuX />
          </button>
        </div>
        <div className="relative aspect-square max-h-[65vh]">
          <Image
            src={images[imageIndex]}
            alt={`${p.name}, view ${imageIndex + 1}`}
            fill
            sizes="(max-width:800px) 90vw, 720px"
            quality={90}
            className="object-contain"
          />
        </div>
        <div className="mt-3 flex items-center justify-center gap-5">
          <button
            type="button"
            aria-label="Previous image"
            className={`${interactive} ${raised} grid size-10 place-items-center rounded-full`}
            onClick={() =>
              setImageIndex((i) => (i + images.length - 1) % images.length)
            }
          >
            <LuArrowLeft />
          </button>
          <span aria-live="polite" className="text-sm">
            {imageIndex + 1} / {images.length}
          </span>
          <button
            type="button"
            aria-label="Next image"
            className={`${interactive} ${raised} grid size-10 place-items-center rounded-full`}
            onClick={() => setImageIndex((i) => (i + 1) % images.length)}
          >
            <LuArrowRight />
          </button>
        </div>
      </dialog>
    </article>
  );
}
