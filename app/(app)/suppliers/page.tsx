"use client";

import { useState } from "react";
import { CalendarDays, Coins, Truck } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import SupplierManager from "@/components/SupplierManager";
import SupplierDailyCash from "@/components/SupplierDailyCash";
import SupplierWeeklySettlement from "@/components/SupplierWeeklySettlement";

const TABS = [
  { id: "suppliers", label: "Suppliers", icon: Truck },
  { id: "daily", label: "Daily cash", icon: Coins },
  { id: "weekly", label: "Weekly hisaab", icon: CalendarDays },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function SuppliersPage() {
  const [tab, setTab] = useState<TabId>("suppliers");

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Suppliers"
        description="Karigar / fabric accounts, daily cash payments, and weekly suit settlement."
      />

      <div className="mb-5 flex flex-wrap gap-1.5">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-semibold transition ${
              tab === id
                ? "bg-[#15202b] text-white"
                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-[#15202b] hover:ring-[#a67c52]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
            {label}
          </button>
        ))}
      </div>

      {tab === "suppliers" ? <SupplierManager /> : null}
      {tab === "daily" ? <SupplierDailyCash key="daily" /> : null}
      {tab === "weekly" ? <SupplierWeeklySettlement key="weekly" /> : null}
    </div>
  );
}
