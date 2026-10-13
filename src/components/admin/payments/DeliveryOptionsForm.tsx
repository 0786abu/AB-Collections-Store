"use client";
import { useState } from "react";
import { LuTruck, LuZap, LuStore, LuCreditCard } from "react-icons/lu";
import { useAdminDispatch, useAdminSelector } from "@/redux/admin/hooks";
import { SaveDeliverySettings } from "@/redux/admin/actions/adminActions";
import Panel, { panelTitle } from "../ui/Panel";
import { Field, Textarea, Toggle } from "../ui/Fields";
import Button from "../ui/Button";
export default function DeliveryOptionsForm() {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const [delivery, setDelivery] = useState(state.delivery);
  const [methods, setMethods] = useState(state.paymentMethods);
  const icons = [LuTruck, LuZap, LuStore];
  return (
    <Panel>
      <h2 className={`${panelTitle} mb-4`}>Delivery options</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          dispatch(SaveDeliverySettings(delivery, methods));
        }}
        className="space-y-3"
      >
        {delivery.map((option, i) => {
          const Icon = icons[i] ?? LuTruck;
          return (
            <div
              key={option.id}
              className="rounded-[16px] border border-[#eee5d7] p-3.5"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[12px] font-medium">
                  <Icon className="text-[#a77d38]" size={20} />
                  {option.name}
                </span>
                <Toggle
                  label="Enabled"
                  checked={option.enabled}
                  onChange={(enabled) =>
                    setDelivery(
                      delivery.map((d) =>
                        d.id === option.id ? { ...d, enabled } : d,
                      ),
                    )
                  }
                />
              </div>
              <Field
                label="Delivery fee (Rs.)"
                type="number"
                min="0"
                step="0.01"
                required
                value={option.price}
                onChange={(e) =>
                  setDelivery(
                    delivery.map((d) =>
                      d.id === option.id
                        ? { ...d, price: Number(e.target.value) }
                        : d,
                    ),
                  )
                }
              />
              {option.id === "collection" && (
                <div className="mt-3">
                  <Textarea
                    label="Pickup instructions"
                    value={option.instructions}
                    onChange={(e) =>
                      setDelivery(
                        delivery.map((d) =>
                          d.id === option.id
                            ? { ...d, instructions: e.target.value }
                            : d,
                        ),
                      )
                    }
                  />
                </div>
              )}
            </div>
          );
        })}
        <p className="text-[10px] leading-5 text-[#9a8b74]">
          Delivery charges are separate from product and bundle savings.
        </p>
        <div className="rounded-[16px] border border-[#eee5d7] p-4">
          <h3 className="mb-3 flex items-center gap-2 text-[13px]! font-semibold!">
            <LuCreditCard size={17} />
            Checkout payment methods
          </h3>
          <div className="flex flex-col gap-2">
            <Toggle
              label="Cash on delivery"
              checked={methods.cod}
              onChange={(cod) => setMethods({ ...methods, cod })}
            />
            <Toggle
              label="Bank transfer"
              checked={methods.bank}
              onChange={(bank) => setMethods({ ...methods, bank })}
            />
          </div>
        </div>
        <Button
          type="submit"
          variant="gold"
          loading={state.pending.delivery}
          className="w-full"
        >
          Save changes
        </Button>
      </form>
    </Panel>
  );
}
