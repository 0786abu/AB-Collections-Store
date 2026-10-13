"use client";
import { useState } from "react";
import { LuPlus, LuX } from "react-icons/lu";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { SaveAttributes } from "@/redux/admin/actions/adminActions";
import Panel, { panelTitle } from "../ui/Panel";
import Button from "../ui/Button";
import { Field } from "../ui/Fields";
import { Badge } from "../ui/Badge";
export default function AttributesPanel() {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const [attributes, setAttributes] = useState(state.attributes);
  const [value, setValue] = useState("");
  return (
    <Panel>
      <h2 className={panelTitle}>Filter attributes</h2>
      <p className="mt-2 text-[12px] leading-6 text-[#968a78]">
        Keep connector and feature labels consistent across your products.
      </p>
      <div className="my-5 flex flex-wrap gap-3">
        {attributes.map((a) => (
          <Badge key={a} className="px-3 py-2">
            {a}
            <button
              aria-label={`Remove ${a}`}
              type="button"
              onClick={() => setAttributes(attributes.filter((v) => v !== a))}
            >
              <LuX size={12} />
            </button>
          </Badge>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Field
          label="New attribute"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="USB-C, Lightning..."
        />
        <Button
          className="self-end"
          onClick={() => {
            if (value.trim()) {
              setAttributes(Array.from(new Set([...attributes, value.trim()])));
              setValue("");
            }
          }}
        >
          <LuPlus size={14} />
          Add
        </Button>
      </div>
      <Button
        variant="gold"
        className="mt-5"
        loading={state.pending.attributes}
        onClick={() => dispatch(SaveAttributes(attributes))}
      >
        Save attributes
      </Button>
    </Panel>
  );
}
