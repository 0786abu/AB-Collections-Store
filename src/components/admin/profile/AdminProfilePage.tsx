"use client";
import { useRef, useState } from "react";
import { LuCamera, LuMail, LuMapPin, LuUserRound } from "react-icons/lu";
import toast from "react-hot-toast";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { SaveAdminProfile } from "@/redux/admin/actions/adminActions";
import { imageToWebp, initials } from "../lib/utils";
import PageHeader from "../ui/PageHeader";
import Panel, { panelTitle } from "../ui/Panel";
import { Field, Toggle } from "../ui/Fields";
import Button from "../ui/Button";
import ProductThumb from "../ui/ProductThumb";
import { Badge } from "../ui/Badge";
export default function AdminProfilePage() {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const [form, setForm] = useState(state.profile);
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  return (
    <>
      <PageHeader
        title="Your workspace identity."
        subtitle="A few personal details for a more considered workspace."
        section="My profile"
      />
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
        <Panel className="text-center">
          <div className="mx-auto mb-4 flex size-28 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gradient-to-br from-[#e5cf9f] to-[#b18745] text-[35px] font-serif text-white shadow-[5px_6px_18px_#9c80502a,-5px_-5px_13px_#ffffff]">
            {form.avatar ? (
              <ProductThumb
                src={form.avatar}
                name={form.name}
                className="size-28 rounded-full border-0"
                cover
              />
            ) : (
              initials(form.name)
            )}
          </div>
          <h2 className="text-[20px]! font-bold! leading-7!">{form.name}</h2>
          <p className="mt-2 text-[11px] text-[#9a8971]">{form.title}</p>
          <div className="mt-3">
            <Badge>Admin workspace</Badge>
          </div>
          <Button
            className="mt-5"
            loading={uploading}
            onClick={() => input.current?.click()}
          >
            <LuCamera size={15} />
            Change photo
          </Button>
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setUploading(true);
              try {
                const avatar = await imageToWebp(file, 400);
                setForm((f) => ({ ...f, avatar }));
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
          <div className="mt-6 space-y-3 border-t border-[#eee5d7] pt-5 text-left text-[11px] text-[#97876f]">
            <p className="flex items-center gap-2 break-all">
              <LuMail size={15} />
              {form.email}
            </p>
            <p className="flex items-center gap-2">
              <LuMapPin size={15} />
              {form.city || "City not added"}
            </p>
          </div>
        </Panel>
        <Panel>
          <h2 className={`${panelTitle} mb-5 flex items-center gap-2`}>
            <LuUserRound size={20} />
            Personal details
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              dispatch(SaveAdminProfile(form));
            }}
          >
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <Field
                label="Full name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <Field
                label="Email address"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <Field
                label="Phone number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <Field
                label="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
              <Field
                label="Profile title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <Field label="Workspace" value="AB Collections" readOnly />
            </div>
            <div className="mt-6 rounded-[17px] border border-[#eee0c8] bg-[#fcf6ea] p-4">
              <Toggle
                label="Show workspace notification indicators"
                checked={form.notifications}
                onChange={(notifications) =>
                  setForm({ ...form, notifications })
                }
              />
              <p className="mt-2 text-[10px] leading-5 text-[#9b886a]">
                Keep new orders, low-stock products and pending reviews within
                view.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button onClick={() => setForm(state.profile)}>
                Reset changes
              </Button>
              <Button
                variant="gold"
                type="submit"
                loading={state.pending.profile}
              >
                Save profile
              </Button>
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}
