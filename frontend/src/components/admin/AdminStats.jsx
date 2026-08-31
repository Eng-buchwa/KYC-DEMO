import { CheckCircle2, ClipboardList, Clock3, XCircle } from "lucide-react";

import Card from "../ui/Card";

export default function AdminStats({ applications }) {
  const stats = [
    { label: "Total applications", value: applications.length, icon: ClipboardList },
    {
      label: "Under review",
      value: applications.filter((item) => item.status === "UNDER_REVIEW").length,
      icon: Clock3,
    },
    {
      label: "Approved",
      value: applications.filter((item) => item.status === "APPROVED").length,
      icon: CheckCircle2,
    },
    {
      label: "Rejected",
      value: applications.filter((item) => item.status === "REJECTED").length,
      icon: XCircle,
    },
  ];

  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="KYC review summary">
      {stats.map(({ label, value, icon: Icon }) => (
        <Card key={label} className="p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">{label}</p>
              <p className="mt-2 text-2xl font-semibold text-ink-900">{value}</p>
            </div>
            <span className="flex size-10 items-center justify-center rounded-lg bg-slate-100 text-ink-700">
              <Icon className="size-5" aria-hidden="true" />
            </span>
          </div>
        </Card>
      ))}
    </section>
  );
}
