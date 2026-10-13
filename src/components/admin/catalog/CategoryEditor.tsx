"use client";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { SaveCategory } from "@/redux/admin/actions/adminActions";
import type { AdminCategory } from "../lib/types";
import { imageToWebp, slugify } from "../lib/utils";
import Modal from "../ui/Modal";
import { Field, Toggle } from "../ui/Fields";
import Button from "../ui/Button";
import ProductThumb from "../ui/ProductThumb";
import ProductPicker from "../ui/ProductPicker";
export default function CategoryEditor({
  category,
  onClose,
}: {
  category: AdminCategory;
  onClose: () => void;
}) {
  const dispatch = useAdminDispatch();
  const state = useAdminSelector((s) => s.admin);
  const [form, setForm] = useState(category);
  const [pick, setPick] = useState(false);
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={category.id ? "Edit category" : "Add category"}
      >
        <div className="space-y-4">
          <Field
            label="Category name"
            required
            value={form.name}
            onChange={(e) =>
              setForm({
                ...form,
                name: e.target.value,
                slug: category.id ? form.slug : slugify(e.target.value),
              })
            }
          />
          <Field
            label="Slug"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
          />
          <ProductThumb src={form.image} className="h-40 w-full" />
          <div className="flex flex-wrap gap-2">
            <Button small onClick={() => setPick(true)}>
              Choose product image
            </Button>
            <Button
              small
              loading={uploading}
              onClick={() => input.current?.click()}
            >
              Upload image
            </Button>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              ref={input}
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
          </div>
          <Toggle
            label="Published"
            checked={form.active}
            onChange={(active) => setForm({ ...form, active })}
          />
          <Button
            variant="gold"
            loading={state.pending.category}
            onClick={async () => {
              if (await dispatch(SaveCategory(form))) onClose();
            }}
          >
            Save category
          </Button>
        </div>
      </Modal>
      <ProductPicker
        open={pick}
        onClose={() => setPick(false)}
        onSelect={(id) =>
          setForm({
            ...form,
            image: state.products.find((p) => p.id === id)?.images[0] ?? "",
          })
        }
      />
    </>
  );
}
