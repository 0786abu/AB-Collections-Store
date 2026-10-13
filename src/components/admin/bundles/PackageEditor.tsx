"use client";
import { useRef, useState } from "react";
import { LuPlus, LuX } from "react-icons/lu";
import toast from "react-hot-toast";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { SavePackage } from "@/redux/admin/actions/adminActions";
import type { CuratedPackage } from "../lib/types";
import { bundleTotal, imageToWebp, money } from "../lib/utils";
import Modal from "../ui/Modal";
import { Field, Textarea, Toggle } from "../ui/Fields";
import Button from "../ui/Button";
import ProductThumb from "../ui/ProductThumb";
import ProductPicker from "../ui/ProductPicker";
export default function PackageEditor({
  pack,
  onClose,
}: {
  pack: CuratedPackage;
  onClose: () => void;
}) {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const [form, setForm] = useState(pack);
  const [pick, setPick] = useState(false);
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const items = state.products.filter((p) => form.productIds.includes(p.id));
  const totals = bundleTotal(items, state.tiers);
  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={pack.id ? "Edit curated package" : "Create curated package"}
        wide
      >
        <div className="grid min-w-0 gap-5 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <Field
              label="Package name"
              value={form.name}
              required
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Textarea
              label="Description"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
            <ProductThumb src={form.image} className="h-40 w-full" cover />
            <Button
              small
              loading={uploading}
              onClick={() => input.current?.click()}
            >
              Change image
            </Button>
            <input
              type="file"
              ref={input}
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploading(true);
                try {
                  const image = await imageToWebp(file);
                  setForm((f) => ({ ...f, image }));
                } catch (error) {
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "Image upload failed.",
                  );
                } finally {
                  setUploading(false);
                }
              }}
            />
            <Toggle
              label="Published"
              checked={form.published}
              onChange={(published) => setForm({ ...form, published })}
            />
          </div>
          <div>
            <h3 className="mb-3 text-[14px]! font-semibold!">
              Products in this package ({form.productIds.length}/5)
            </h3>
            <div className="space-y-2">
              {form.productIds.map((id) => {
                const p = state.products.find((p) => p.id === id);
                return (
                  <div
                    key={id}
                    className="flex items-center gap-2 rounded-xl border border-[#eee5d7] p-2"
                  >
                    <ProductThumb src={p?.images[0]} className="size-10" />
                    <span className="min-w-0 flex-1 text-[10px] leading-5">
                      {p?.name}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${p?.name}`}
                      onClick={() =>
                        setForm({
                          ...form,
                          productIds: form.productIds.filter(
                            (pid) => pid !== id,
                          ),
                        })
                      }
                    >
                      <LuX size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
            <Button
              className="mt-3 w-full"
              disabled={form.productIds.length >= 5}
              onClick={() => setPick(true)}
            >
              <LuPlus size={14} />
              Add product
            </Button>
            <dl className="mt-5 space-y-3 rounded-[16px] bg-[#f9f4e8] p-4 text-[11px]">
              <div className="flex justify-between gap-2">
                <dt>Package subtotal</dt>
                <dd>{money(totals.subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Saving ({totals.percent}%)</dt>
                <dd className="text-[#378348]">−{money(totals.savings)}</dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#e8dabe] pt-3">
                <dt>Bundle total</dt>
                <dd className="font-bold text-[#a07635]">
                  {money(totals.total)}
                </dd>
              </div>
            </dl>
            <Button
              variant="gold"
              className="mt-5 w-full"
              loading={state.pending.package}
              onClick={async () => {
                if (await dispatch(SavePackage(form))) onClose();
              }}
            >
              Save package
            </Button>
          </div>
        </div>
      </Modal>
      <ProductPicker
        open={pick}
        onClose={() => setPick(false)}
        bundle
        excluded={form.productIds}
        selected={form.productIds}
        onSelect={(id) => {
          if (form.productIds.length < 5)
            setForm({ ...form, productIds: [...form.productIds, id] });
        }}
      />
    </>
  );
}
