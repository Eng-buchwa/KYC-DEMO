const tones = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  primary: "bg-brand-50 text-brand-700 ring-brand-200",
  success: "bg-success-50 text-success-600 ring-emerald-200",
  warning: "bg-warning-50 text-warning-600 ring-amber-200",
  danger: "bg-danger-50 text-danger-600 ring-red-200",
};

const statusTones = {
  PENDING: "neutral",
  PENDING_KYC: "warning",
  PENDING_VERIFICATION: "warning",
  UNDER_REVIEW: "warning",
  ACTIVE: "success",
  APPROVED: "success",
  SUSPENDED: "danger",
  REJECTED: "danger",
};

export function formatStatus(status) {
  if (!status) return "Not started";
  return status
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function StatusBadge({ children, status, tone, className = "" }) {
  const resolvedTone = tone ?? statusTones[status] ?? "neutral";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tones[resolvedTone]} ${className}`}
    >
      {children ?? formatStatus(status)}
    </span>
  );
}
