"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import {
  createSupplierPayment,
  deleteSupplierPayment,
  getSuppliersDailySummary,
  listSupplierPayments,
  listSuppliers,
} from "@/lib/api";
import {
  SUPPLIER_PAYMENT_METHODS,
  SUPPLIER_PAYMENT_METHOD_LABELS,
  formatRs,
  todayISO,
} from "@/lib/constants";
import type { DailySummary, Supplier, SupplierPayment } from "@/lib/suppliers";
import SupplierTypeBadge from "@/components/ui/SupplierTypeBadge";

type PaymentForm = {
  supplier: string;
  amount: string;
  method: string;
  note: string;
};

const emptyPaymentForm = (): PaymentForm => ({
  supplier: "",
  amount: "",
  method: "cash",
  note: "",
});

export default function SupplierDailyCash() {
  const [date, setDate] = useState(todayISO());
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [payments, setPayments] = useState<SupplierPayment[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState<PaymentForm>(emptyPaymentForm);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryRes, paymentsRes] = await Promise.all([
        getSuppliersDailySummary({ date }),
        listSupplierPayments({ date }),
      ]);
      setSummary(summaryRes.data);
      setPayments(paymentsRes.data);
    } catch {
      setError("Could not load daily supplier cash. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    listSuppliers({ active: 1 })
      .then(({ data }) => setSuppliers(data))
      .catch(() => {
        /* keep the form usable without the supplier list */
      });
  }, []);

  async function addPayment(e: FormEvent) {
    e.preventDefault();
    if (!form.supplier) {
      setError("Select a supplier.");
      return;
    }
    const amount = Number(form.amount);
    if (!amount || amount <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");
    try {
      await createSupplierPayment({
        supplier: Number(form.supplier),
        amount: amount.toFixed(2),
        method: form.method,
        note: form.note.trim(),
        date,
      });
      setForm(emptyPaymentForm());
      await load();
      setMessage("Payment recorded.");
    } catch {
      setError("Failed to record payment.");
    } finally {
      setSaving(false);
    }
  }

  async function removePayment(payment: SupplierPayment) {
    const name = payment.supplier_detail?.name ?? "this supplier";
    if (!confirm(`Delete this ${formatRs(payment.amount)} payment to ${name}?`)) {
      return;
    }
    setBusyId(payment.id);
    setError("");
    setMessage("");
    try {
      await deleteSupplierPayment(payment.id);
      await load();
      setMessage("Payment deleted.");
    } catch {
      setError("Failed to delete payment.");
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

      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Date
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="input-pro w-auto"
          />
        </div>
        <button
          type="button"
          onClick={() => setDate(todayISO())}
          className="btn-secondary"
        >
          Today
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Cash paid
          </p>
          <p className="mt-1 font-serif text-2xl text-[#15202b]">
            {formatRs(summary?.total_paid)}
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Suits received
          </p>
          <p className="mt-1 font-serif text-2xl text-[#15202b]">
            {Number(summary?.total_suits_qty ?? 0).toLocaleString("en-PK")}
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Suits value
          </p>
          <p className="mt-1 font-serif text-2xl text-[#15202b]">
            {formatRs(summary?.total_suits_value)}
          </p>
        </div>
      </div>

      <form onSubmit={addPayment} className="panel space-y-4 p-4 shadow-sm sm:p-6">
        <h2 className="font-serif text-xl text-[#15202b]">
          Add cash payment — {date}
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
              Amount (Rs)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="0"
              className="input-pro"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-500">
              Method
            </label>
            <select
              value={form.method}
              onChange={(e) => setForm({ ...form, method: e.target.value })}
              className="input-pro"
            >
              {SUPPLIER_PAYMENT_METHODS.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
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
        </div>
        <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto">
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Record payment
        </button>
      </form>

      <section className="panel overflow-hidden shadow-sm">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="font-serif text-lg text-[#15202b]">
            Payments on {date}
          </h2>
        </div>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading payments…
          </div>
        ) : payments.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            No payments recorded for this date.
          </p>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {payments.map((payment) => (
                <div key={payment.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-[#15202b]">
                        {payment.supplier_detail?.name ?? "Supplier"}
                      </p>
                      <p className="font-mono text-[11px] text-[#a67c52]">
                        {payment.supplier_detail?.serial_number}
                      </p>
                      {payment.note ? (
                        <p className="text-sm text-slate-500">{payment.note}</p>
                      ) : null}
                    </div>
                    <p className="font-serif text-lg text-[#15202b]">
                      {formatRs(payment.amount)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="badge bg-slate-100 text-slate-600">
                      {SUPPLIER_PAYMENT_METHOD_LABELS[payment.method] ??
                        payment.method}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === payment.id}
                      onClick={() => removePayment(payment)}
                      className="btn-secondary min-h-10 px-3 text-xs text-red-600"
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
                    <th>Supplier</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Note</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        <span className="font-medium text-[#15202b]">
                          {payment.supplier_detail?.name ?? "Supplier"}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-[#a67c52]">
                          {payment.supplier_detail?.serial_number}
                        </span>
                      </td>
                      <td className="font-medium">{formatRs(payment.amount)}</td>
                      <td>
                        {SUPPLIER_PAYMENT_METHOD_LABELS[payment.method] ??
                          payment.method}
                      </td>
                      <td className="text-slate-500">{payment.note || "—"}</td>
                      <td>
                        <button
                          type="button"
                          disabled={busyId === payment.id}
                          onClick={() => removePayment(payment)}
                          className="btn-secondary px-2 py-1 text-xs text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="panel overflow-hidden shadow-sm">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="font-serif text-lg text-[#15202b]">
            Per-supplier summary — {date}
          </h2>
        </div>
        {(summary?.suppliers ?? []).length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Nothing recorded for this date.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-pro">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Type</th>
                  <th>Cash paid</th>
                  <th>Payments</th>
                  <th>Suits qty</th>
                  <th>Suits value</th>
                </tr>
              </thead>
              <tbody>
                {(summary?.suppliers ?? []).map((row) => (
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
                    <td className="font-medium">
                      {formatRs(row.payments_total)}
                    </td>
                    <td>{row.payments_count}</td>
                    <td>{Number(row.suits_qty).toLocaleString("en-PK")}</td>
                    <td>{formatRs(row.suits_value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
