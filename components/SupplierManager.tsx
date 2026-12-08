"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import {
  collectSupplierFromOrders,
  createSupplier,
  deleteSupplier,
  listSuppliers,
  updateSupplier,
} from "@/lib/api";
import {
  ORDER_ITEM_TYPES,
  SUPPLIER_TYPES,
  SUPPLIER_TYPE_LABELS,
  formatRs,
  todayISO,
} from "@/lib/constants";
import type { Supplier } from "@/lib/suppliers";
import PkPhoneInput from "@/components/PkPhoneInput";
import SupplierTypeBadge from "@/components/ui/SupplierTypeBadge";

type FormState = {
  name: string;
  phone: string;
  address: string;
  supplier_type: string;
  custom_type: string;
  default_rate_per_suit: string;
  notes: string;
  is_active: boolean;
  rates: Record<string, string>;
};

const CUSTOM_TYPE = "__custom__";

function emptyRates(): Record<string, string> {
  return Object.fromEntries(
    ORDER_ITEM_TYPES.map((item) => [item.value, ""])
  ) as Record<string, string>;
}

function emptyForm(): FormState {
  return {
    name: "",
    phone: "",
    address: "",
    supplier_type: "karigar",
    custom_type: "",
    default_rate_per_suit: "",
    notes: "",
    is_active: true,
    rates: emptyRates(),
  };
}

function itemTypeLabel(code: string): string {
  return (
    ORDER_ITEM_TYPES.find((item) => item.value === code)?.label ?? code
  );
}

export default function SupplierManager() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await listSuppliers();
      setSuppliers(data);
    } catch {
      setError("Could not load suppliers. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(
    () => ({
      total: suppliers.length,
      karigar: suppliers.filter((s) => s.supplier_type === "karigar").length,
      fabric: suppliers.filter((s) => s.supplier_type === "fabric").length,
      active: suppliers.filter((s) => s.is_active).length,
    }),
    [suppliers]
  );

  function resetForm() {
    setForm(emptyForm());
    setEditingId(null);
  }

  function startEdit(supplier: Supplier) {
    const knownType = SUPPLIER_TYPES.some(
      (type) => type.value === supplier.supplier_type
    );
    setEditingId(supplier.id);
    setError("");
    setMessage("");
    setForm({
      name: supplier.name,
      phone: supplier.phone ?? "",
      address: supplier.address ?? "",
      supplier_type: knownType ? supplier.supplier_type : CUSTOM_TYPE,
      custom_type: knownType ? "" : supplier.supplier_type,
      default_rate_per_suit: String(supplier.default_rate_per_suit ?? ""),
      notes: supplier.notes ?? "",
      is_active: supplier.is_active,
      rates: {
        ...emptyRates(),
        ...Object.fromEntries(
          (supplier.rates ?? []).map((rate) => [
            rate.item_type,
            String(rate.rate),
          ])
        ),
      },
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveSupplier(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Supplier name is required.");
      return;
    }

    const rateEntries = Object.entries(form.rates).filter(
      ([, value]) => value.trim() !== ""
    );
    const supplierType =
      form.supplier_type === CUSTOM_TYPE
        ? form.custom_type.trim()
        : form.supplier_type;
    if (!supplierType) {
      setError("Custom supplier type is required.");
      return;
    }
    const payload = {
      name: form.name.trim(),
      phone: form.phone || "",
      address: form.address.trim(),
      supplier_type: supplierType,
      notes: form.notes.trim(),
      is_active: form.is_active,
      default_rate_per_suit: Number(form.default_rate_per_suit || 0).toFixed(2),
      rates: rateEntries.map(([item_type, rate]) => ({
        item_type,
        rate: Number(rate || 0).toFixed(2),
      })),
    };

    setSaving(true);
    setError("");
    setMessage("");
    try {
      if (editingId) {
        await updateSupplier(editingId, payload);
      } else {
        await createSupplier(payload);
      }
      const savedName = payload.name;
      await load();
      resetForm();
      setMessage(`Saved ${savedName}.`);
    } catch {
      setError("Failed to save supplier. Check the form values.");
    } finally {
      setSaving(false);
    }
  }

  async function collectSuits(supplier: Supplier) {
    setBusyId(supplier.id);
    setError("");
    setMessage("");
    try {
      const { data } = await collectSupplierFromOrders(supplier.id, {
        date: todayISO(),
      });
      setMessage(
        `${supplier.name}: ${data.created} suit entr${
          data.created === 1 ? "y" : "ies"
        } created, ${data.skipped} already collected.`
      );
    } catch {
      setError("Failed to collect suits from orders.");
    } finally {
      setBusyId(null);
    }
  }

  async function removeSupplier(supplier: Supplier) {
    if (
      !confirm(
        `Delete ${supplier.name}? This also removes their payments and suit entries.`
      )
    ) {
      return;
    }
    setBusyId(supplier.id);
    setError("");
    setMessage("");
    try {
      await deleteSupplier(supplier.id);
      if (editingId === supplier.id) resetForm();
      await load();
      setMessage(`Deleted ${supplier.name}.`);
    } catch {
      setError("Failed to delete supplier.");
    } finally {
      setBusyId(null);
    }
  }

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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Suppliers", value: stats.total },
          { label: "Karigar", value: stats.karigar },
          { label: "Fabric", value: stats.fabric },
          { label: "Active", value: stats.active },
        ].map((card) => (
          <div key={card.label} className="panel p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {card.label}
            </p>
            <p className="mt-1 font-serif text-2xl text-[#15202b]">{card.value}</p>
          </div>
        ))}
      </div>

      <form
        onSubmit={saveSupplier}
        className="panel space-y-4 p-4 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl text-[#15202b]">
            {editingId ? "Edit supplier" : "Add supplier"}
          </h2>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="btn-secondary px-2 py-1 text-xs"
            >
              <X className="h-3 w-3" />
              Cancel edit
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500">
              Name
            </label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Rashid Karigar"
              className="input-pro"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500">
              Phone (optional)
            </label>
            <PkPhoneInput
              value={form.phone}
              onChange={(phone) => setForm({ ...form, phone })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500">
              Type
            </label>
            <select
              value={form.supplier_type}
              onChange={(e) =>
                setForm({
                  ...form,
                  supplier_type: e.target.value,
                  custom_type:
                    e.target.value === CUSTOM_TYPE ? form.custom_type : "",
                })
              }
              className="input-pro"
            >
              {SUPPLIER_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
              <option value={CUSTOM_TYPE}>+ Custom type…</option>
            </select>
            {form.supplier_type === CUSTOM_TYPE ? (
              <input
                value={form.custom_type}
                onChange={(e) =>
                  setForm({ ...form, custom_type: e.target.value })
                }
                placeholder="Enter custom type (e.g. Darzi)"
                aria-label="Custom supplier type"
                className="input-pro mt-2"
                required
              />
            ) : null}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500">
              Default rate per suit (Rs)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.default_rate_per_suit}
              onChange={(e) =>
                setForm({ ...form, default_rate_per_suit: e.target.value })
              }
              placeholder="0"
              className="input-pro"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500">
              Address (optional)
            </label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input-pro"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500">
              Notes (optional)
            </label>
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="input-pro"
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-slate-500">
            Per-suit-type rates (blank = use default rate)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ORDER_ITEM_TYPES.map((item) => (
              <div key={item.value}>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  {item.label}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.rates[item.value] ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      rates: { ...form.rates, [item.value]: e.target.value },
                    })
                  }
                  placeholder="default"
                  className="input-pro"
                />
              </div>
            ))}
          </div>
        </div>

        <label className="inline-flex min-h-10 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            className="h-5 w-5 accent-[#a67c52]"
          />
          Active
        </label>

        <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto">
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : editingId ? (
            <Pencil className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {editingId ? "Update supplier" : "Add supplier"}
        </button>
      </form>

      <section className="panel overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading suppliers…
          </div>
        ) : suppliers.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            No suppliers yet. Add one above.
          </p>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {suppliers.map((supplier) => (
                <div
                  key={supplier.id}
                  className={`space-y-3 p-4 ${
                    supplier.is_active ? "" : "opacity-60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-[#15202b]">
                        {supplier.name}
                      </p>
                      <p className="font-mono text-[11px] text-[#a67c52]">
                        {supplier.serial_number}
                      </p>
                      {supplier.phone ? (
                        <p className="text-sm text-slate-400">{supplier.phone}</p>
                      ) : null}
                    </div>
                    <SupplierTypeBadge type={supplier.supplier_type} />
                  </div>
                  <p className="text-sm text-slate-500">
                    Default {formatRs(supplier.default_rate_per_suit)} / suit
                  </p>
                  {(supplier.rates ?? []).length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {supplier.rates.map((rate) => (
                        <span
                          key={rate.item_type}
                          className="rounded-md bg-[#f4f6f8] px-2 py-0.5 text-[11px] text-slate-600"
                        >
                          {itemTypeLabel(rate.item_type)} {formatRs(rate.rate)}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <button
                      type="button"
                      disabled={busyId === supplier.id}
                      onClick={() => collectSuits(supplier)}
                      className="btn-secondary min-h-10 justify-center px-3 text-xs"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Collect suits
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(supplier)}
                      className="btn-secondary min-h-10 justify-center px-3 text-xs"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyId === supplier.id}
                      onClick={() => removeSupplier(supplier)}
                      className="btn-secondary min-h-10 justify-center px-3 text-xs text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="table-pro">
                <thead>
                  <tr>
                    <th>Serial</th>
                    <th>Supplier</th>
                    <th>Type</th>
                    <th>Phone</th>
                    <th>Default rate</th>
                    <th>Type rates</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map((supplier) => (
                    <tr
                      key={supplier.id}
                      className={supplier.is_active ? "" : "opacity-60"}
                    >
                      <td className="font-mono text-xs text-[#a67c52]">
                        {supplier.serial_number}
                      </td>
                      <td className="font-medium text-[#15202b]">
                        {supplier.name}
                        {!supplier.is_active ? (
                          <span className="ml-2 text-[11px] text-slate-400">
                            inactive
                          </span>
                        ) : null}
                      </td>
                      <td>
                        <SupplierTypeBadge type={supplier.supplier_type} />
                      </td>
                      <td className="text-slate-400">
                        {supplier.phone || "—"}
                      </td>
                      <td>{formatRs(supplier.default_rate_per_suit)}</td>
                      <td>
                        {(supplier.rates ?? []).length === 0 ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {supplier.rates.map((rate) => (
                              <span
                                key={rate.item_type}
                                className="rounded-md bg-[#f4f6f8] px-2 py-0.5 text-[11px] text-slate-600"
                              >
                                {itemTypeLabel(rate.item_type)}{" "}
                                {formatRs(rate.rate)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            disabled={busyId === supplier.id}
                            onClick={() => collectSuits(supplier)}
                            className="btn-secondary px-2 py-1 text-xs"
                            title="Create suit entries from linked order items"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Collect
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(supplier)}
                            className="btn-secondary px-2 py-1 text-xs"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === supplier.id}
                            onClick={() => removeSupplier(supplier)}
                            className="btn-secondary px-2 py-1 text-xs text-red-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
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
        Collect suits: order items assigned to a supplier create suit entries at
        the supplier&apos;s rate.{" "}
        {SUPPLIER_TYPE_LABELS.karigar} suppliers are paid per suit weekly; fabric
        suppliers usually settle by daily cash.
      </p>
    </div>
  );
}
