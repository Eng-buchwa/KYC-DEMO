import { Building2, CalendarDays, Landmark } from "lucide-react";
import { Link } from "react-router";

import Card from "../ui/Card";
import StatusBadge, { formatStatus } from "../ui/StatusBadge";

function formatDate(value) {
  if (!value) return "Not available";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function OrganizationCard({ organization }) {
  const details = [
    { label: "Organization type", value: formatStatus(organization.organization_type), icon: Landmark },
    { label: "Created", value: formatDate(organization.created_at), icon: CalendarDays },
  ];

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-5 border-b border-slate-200 px-5 py-6 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="flex min-w-0 items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-white">
            <Building2 className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Registered organization
            </p>
            <h3 className="mt-1 truncate text-xl font-semibold text-ink-900">
              {organization.name}
            </h3>
          </div>
        </div>
        <StatusBadge status={organization.status} className="self-start" />
      </div>

      <dl className="grid gap-px bg-slate-200 sm:grid-cols-2">
        {details.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-3 bg-white px-5 py-5 sm:px-6">
            <Icon className="size-4 text-slate-400" aria-hidden="true" />
            <div>
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink-900">{value}</dd>
            </div>
          </div>
        ))}
      </dl>

      {organization.status === "PENDING_KYC" ? (
        <div className="flex flex-col gap-3 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm text-slate-600">Complete KYC to continue organization onboarding.</p>
          <Link
            to="/kyc"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-ink-800 shadow-sm transition-colors hover:bg-slate-50"
          >
            Continue to KYC
          </Link>
        </div>
      ) : null}
    </Card>
  );
}
