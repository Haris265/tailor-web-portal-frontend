"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
} from "lucide-react";
import {
  createSupplierSuitEntry,
  getSuppliersWeeklySummary,
  listSuppliers,
} from "@/lib/api";
import {
  ORDER_ITEM_TYPES,
  formatRs,
  mondayOfWeek,
  shiftISODate,
  todayISO,
} from "@/lib/constants";
import type { Supplier, WeeklySummary } from "@/lib/suppliers";
import SupplierTypeBadge from "@/components/ui/SupplierTypeBadge";

type SuitForm = {
  supplier: string;
  item_type: string;
  qty: string;
  date: string;
  note: string;
};

const emptySuitForm = (): SuitForm => ({
  supplier: "",
  item_type: "simple_suit",
  qty: "",
  date: todayISO(),
  note: "",
});

function balanceClass(value: string): string {
  const amount = Number(value);
  if (amount > 0) return "text-emerald-600";
  if (amount < 0) return "text-red-600";
  return "text-slate-500";
}

export default function SupplierWeeklySettlement() {
  const [weekStart, setWeekStart] = useState(mondayOfWeek());
  const [summary, setSummary] = useState<WeeklySummary | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState<SuitForm>(emptySuitForm);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryRes, suppliersRes] = await Promise.all([
        getSuppliersWeeklySummary({ week_start: weekStart }),
        listSuppliers({ active: 1 }),
      ]);
      setSummary(summaryRes.data);
      setSuppliers(suppliersRes.data);
    } catch {
      setError("Could not load the weekly settlement. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    load();
  }, [load]);

  async function addSuits(e: FormEvent) {
    e.preventDefault();
    if (!form.supplier) {
      setError("Select a supplier.");
      return;
    }
    const qty = Number(form.qty);
    if (!qty || qty <= 0) {
      setError("Enter a suit quantity greater than zero.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");
    try {
      await createSupplierSuitEntry({
        supplier: Number(form.supplier),
        item_type: form.item_type,
        qty: qty.toFixed(2),
        date: form.date || todayISO(),
        note: form.note.trim(),
      });
      const supplierName =
        suppliers.find((s) => s.id === Number(form.supplier))?.name ??
        "supplier";
      setForm({ ...emptySuitForm(), supplier: form.supplier });
      await load();
      setMessage(`Added ${qty} suit(s) for ${supplierName}.`);
    } catch {
      setError("Failed to add suit entry.");
    } finally {
      setSaving(false);
    }
  }

  const rows = summary?.suppliers ?? [];
  const totals = summary?.totals;

  return (
    <div className="space-y-6">
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Week starts
          </label>
          <input
            type="date"
            value={weekStart}
            onChange={(e) => e.target.value && setWeekStart(e.target.value)}
            className="input-pro w-auto"
          />
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setWeekStart(shiftISODate(weekStart, -7))}
            className="btn-secondary px-2 py-2"
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setWeekStart(shiftISODate(weekStart, 7))}
            className="btn-secondary px-2 py-2"
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setWeekStart(mondayOfWeek())}
            className="btn-secondary"
          >
            This week
          </button>
        </div>
        {summary ? (
          <p className="flex items-center gap-1.5 text-sm text-slate-500 sm:ml-auto">
            <CalendarDays className="h-4 w-4 text-[#a67c52]" />
            {summary.week_start} → {summary.week_end}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Suits qty
          </p>
          <p className="mt-1 font-serif text-2xl text-[#15202b]">
            {Number(totals?.suits_qty ?? 0).toLocaleString("en-PK")}
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Suits value
          </p>
          <p className="mt-1 font-serif text-2xl text-[#15202b]">
            {formatRs(totals?.suits_value)}
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Paid this week
          </p>
          <p className="mt-1 font-serif text-2xl text-[#15202b]">
            {formatRs(totals?.paid)}
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Balance
          </p>
          <p
            className={`mt-1 font-serif text-2xl ${balanceClass(
              totals?.balance ?? "0"
            )}`}
          >
            {formatRs(totals?.balance)}
          </p>
        </div>
      </div>

      <section className="panel overflow-hidden shadow-sm">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="font-serif text-lg text-[#15202b]">
            Weekly settlement per supplier
          </h2>
        </div>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading settlement…
          </div>
        ) : rows.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            No suppliers yet. Add suppliers first.
          </p>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {rows.map((row) => (
                <div key={row.supplier_id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-[#15202b]">{row.name}</p>
                      <p className="font-mono text-[11px] text-[#a67c52]">
                        {row.serial_number}
                      </p>
                    </div>
                    <SupplierTypeBadge type={row.supplier_type} />
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Suits</dt>
                      <dd>{Number(row.suits_qty).toLocaleString("en-PK")}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Value</dt>
                      <dd>{formatRs(row.suits_value)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Paid</dt>
                      <dd>{formatRs(row.paid)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Balance</dt>
                      <dd className={balanceClass(row.balance)}>
                        {formatRs(row.balance)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">To pay</dt>
                      <dd className="font-medium">{formatRs(row.payable)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">All-time</dt>
                      <dd className={balanceClass(row.all_time_balance)}>
                        {formatRs(row.all_time_balance)}
                      </dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="table-pro">
                <thead>
                  <tr>
                    <th>Supplier</th>
                    <th>Type</th>
                    <th>Suits qty</th>
                    <th>Suits value</th>
                    <th>Paid</th>
                    <th>Balance</th>
                    <th>To pay</th>
                    <th>All-time balance</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.supplier_id}>
                      <td>
                        <span className="font-medium text-[#15202b]">
                          {row.name}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-[#a67c52]">
                          {row.serial_number}
                        </span>
                      </td>
                      <td>
                        <SupplierTypeBadge type={row.supplier_type} />
                      </td>
                      <td>{Number(row.suits_qty).toLocaleString("en-PK")}</td>
                      <td>{formatRs(row.suits_value)}</td>
                      <td>{formatRs(row.paid)}</td>
                      <td className={`font-medium ${balanceClass(row.balance)}`}>
                        {formatRs(row.balance)}
                      </td>
                      <td className="font-medium">{formatRs(row.payable)}</td>
                      <td className={balanceClass(row.all_time_balance)}>
                        {formatRs(row.all_time_balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <p className="text-xs text-slate-500">
        Balance = cash paid − suit value. Positive means the supplier has an
        advance with the shop; negative means the shop still has to pay. &quot;To
        pay&quot; shows the unpaid amount for this week.
      </p>

      <form onSubmit={addSuits} className="panel space-y-4 p-4 shadow-sm sm:p-6">
        <h2 className="font-serif text-xl text-[#15202b]">
          Add suits received
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500">
              Supplier
            </label>
            <select
              value={form.supplier}
              onChange={(e) => setForm({ ...form, supplier: e.target.value })}
              className="input-pro"
              required
            >
              <option value="">Select supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name} ({supplier.serial_number})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500">
              Item type
            </label>
            <select
              value={form.item_type}
              onChange={(e) => setForm({ ...form, item_type: e.target.value })}
              className="input-pro"
            >
              {ORDER_ITEM_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500">
              Qty
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.qty}
              onChange={(e) => setForm({ ...form, qty: e.target.value })}
              placeholder="0"
              className="input-pro"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500">
              Date
            </label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="input-pro"
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-500">
            Note (optional)
          </label>
          <input
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="input-pro"
          />
        </div>
        <p className="text-xs text-slate-500">
          Rate is filled automatically from the supplier&apos;s default or
          per-type rate.
        </p>
        <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto">
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Add suit entry
        </button>
      </form>
    </div>
  );
}
