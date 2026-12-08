import { SUPPLIER_TYPE_LABELS } from "@/lib/constants";

const STYLES: Record<string, string> = {
  karigar: "bg-[rgba(166,124,82,0.12)] text-[#a67c52]",
  fabric: "bg-blue-50 text-blue-700",
  cutter: "bg-emerald-50 text-emerald-700",
  other: "bg-slate-100 text-slate-600",
};

export default function SupplierTypeBadge({ type }: { type: string }) {
  return (
    <span className={`badge ${STYLES[type] ?? STYLES.other}`}>
      {SUPPLIER_TYPE_LABELS[type] ?? type}
    </span>
  );
}
