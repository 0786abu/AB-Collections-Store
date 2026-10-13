"use client";
import { useState } from "react";
import { LuPlus, LuPencil } from "react-icons/lu";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { SaveBrand } from "@/redux/admin/actions/adminActions";
import type { AdminBrand } from "../lib/types";
import Panel from "../ui/Panel";
import { Field, Toggle } from "../ui/Fields";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
export default function BrandsPanel() {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const [edit, setEdit] = useState<AdminBrand | null>(null);
  const [query, setQuery] = useState("");
  return (
    <>
      <div className="mb-4 flex flex-wrap justify-between gap-3">
        <Field
          aria-label="Search brands"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search brands..."
        />
        <Button
          variant="gold"
          onClick={() => setEdit({ id: "", name: "", active: true })}
        >
          <LuPlus size={15} />
          Add brand
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {state.brands
          .filter((b) => b.name.toLowerCase().includes(query.toLowerCase()))
          .map((b) => (
            <Panel key={b.id}>
              <div className="flex items-center justify-between gap-3">
                <b className="text-[19px] tracking-tight text-[#746043]">
                  {b.name}
                </b>
                <Button
                  small
                  aria-label={`Edit ${b.name}`}
                  onClick={() => setEdit(b)}
                >
                  <LuPencil size={13} />
                </Button>
              </div>
              <p className="my-3 text-[11px] text-[#958977]">
                {state.products.filter((p) => p.brand === b.name).length}{" "}
                products
              </p>
              <Toggle
                label={b.active ? "Active" : "Inactive"}
                checked={b.active}
                disabled={state.pending.brand}
                onChange={(active) => dispatch(SaveBrand({ ...b, active }))}
              />
            </Panel>
          ))}
      </div>
      {edit && (
        <Modal
          open
          onClose={() => setEdit(null)}
          title={edit.id ? "Edit brand" : "Add brand"}
        >
          <Field
            label="Brand name"
            value={edit.name}
            onChange={(e) => setEdit({ ...edit, name: e.target.value })}
          />
          <div className="my-3">
            <Toggle
              label="Active"
              checked={edit.active}
              onChange={(active) => setEdit({ ...edit, active })}
            />
          </div>
          <Button
            variant="gold"
            loading={state.pending.brand}
            onClick={async () => {
              if (await dispatch(SaveBrand(edit))) setEdit(null);
            }}
          >
            Save brand
          </Button>
        </Modal>
      )}
    </>
  );
}
