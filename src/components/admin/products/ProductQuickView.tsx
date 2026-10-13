"use client";
import { useState } from "react";
import type { AdminProduct } from "../lib/types";
import { money } from "../lib/utils";
import Modal from "../ui/Modal";
import ProductThumb from "../ui/ProductThumb";
import { Badge, StatusBadge } from "../ui/Badge";
import Button from "../ui/Button";
export default function ProductQuickView({
  product: p,
  onClose,
}: {
  product: AdminProduct;
  onClose: () => void;
}) {
  const [image, setImage] = useState(0);
  return (
    <Modal open onClose={onClose} title="Product preview" wide>
      <div className="grid min-w-0 gap-5 sm:grid-cols-2">
        <div>
          <ProductThumb
            src={p.images[image]}
            name={p.name}
            className="h-72 w-full"
          />
          <div className="mt-3 flex gap-2">
            {p.images.map((src, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setImage(i)}
                aria-label={`Show image ${i + 1}`}
                aria-pressed={image === i}
                className={
                  image === i
                    ? "rounded-xl ring-2 ring-[#b38b4d]"
                    : "rounded-xl"
                }
              >
                <ProductThumb src={src} className="size-12" />
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            <StatusBadge status={p.publication} />
            <Badge tone="gray">{p.condition}</Badge>
          </div>
          <p className="text-[11px] text-[#9e8e73]">{p.brand}</p>
          <h2 className="mt-2 text-[24px]! font-bold! leading-8!">{p.name}</h2>
          <strong className="my-4 block text-[25px] text-[#a37530]">
            {money(p.price)}
          </strong>
          <p className="text-[12px] leading-6 text-[#8c806f]">
            {p.description}
          </p>
          <dl className="my-4 divide-y divide-[#eee5d7]">
            {Object.entries(p.specs)
              .slice(0, 6)
              .map(([key, value]) => (
                <div
                  key={key}
                  className="grid grid-cols-2 gap-3 py-2 text-[10px]"
                >
                  <dt className="text-[#9d8d73]">{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
          <Button href={`/admin/products/${p.id}/edit`} variant="gold">
            Edit product
          </Button>
        </div>
      </div>
    </Modal>
  );
}
