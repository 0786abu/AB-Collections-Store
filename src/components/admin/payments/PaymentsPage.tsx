"use client";
import { useState } from "react";
import { LuWallet, LuHandCoins, LuFileCheck } from "react-icons/lu";
import { useAdminSelector } from "@/redux/admin/hooks";
import { money } from "../lib/utils";
import PageHeader from "../ui/PageHeader";
import StatCard from "../ui/StatCard";
import Tabs from "../ui/Tabs";
import PaymentRecords from "./PaymentRecords";
import DeliveryOptionsForm from "./DeliveryOptionsForm";
const tabs = ["Payment records", "Delivery options"] as const;
export default function PaymentsPage() {
  const orders = useAdminSelector((s) => s.admin.orders);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Payment records");
  const paid = orders
    .filter((o) => o.paymentStatus === "Paid" && o.status !== "Cancelled")
    .reduce((sum, o) => sum + o.total, 0);
  const cod = orders
    .filter(
      (o) =>
        o.paymentStatus === "Awaiting collection" && o.status !== "Cancelled",
    )
    .reduce((sum, o) => sum + o.total, 0);
  return (
    <>
      <PageHeader
        title="Payments, clearly handled."
        subtitle="Track collections and manage checkout delivery options."
        section="Payments & delivery"
      />
      <div className="mb-5">
        <Tabs items={tabs} value={tab} onChange={setTab} />
      </div>
      {tab === "Payment records" ? (
        <div className="grid min-w-0 items-start gap-5 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <StatCard
                label="Collected payments"
                value={money(paid)}
                icon={LuWallet}
              />
              <StatCard
                label="COD awaiting collection"
                value={money(cod)}
                icon={LuHandCoins}
              />
              <StatCard
                label="Transfers to verify"
                value={
                  orders.filter(
                    (o) =>
                      o.paymentStatus === "Awaiting verification" &&
                      o.status !== "Cancelled",
                  ).length
                }
                icon={LuFileCheck}
              />
            </div>
            <PaymentRecords />
          </div>
          <DeliveryOptionsForm />
        </div>
      ) : (
        <div className="max-w-2xl">
          <DeliveryOptionsForm />
        </div>
      )}
    </>
  );
}
