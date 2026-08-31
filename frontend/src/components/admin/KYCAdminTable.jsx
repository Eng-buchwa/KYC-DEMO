import { ArrowRight, Inbox } from "lucide-react";
import { Link } from "react-router";

import StatusBadge, { formatStatus } from "../ui/StatusBadge";

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function KYCAdminTable({ applications, hasFilters }) {
  if (!applications.length) {
    return (
      <div className="px-6 py-14 text-center">
        <Inbox className="mx-auto size-8 text-slate-300" aria-hidden="true" />
        <h3 className="mt-4 text-sm font-semibold text-ink-900">
          {hasFilters ? "No matching applications" : "No KYC applications"}
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          {hasFilters
            ? "Adjust the status filter or search terms."
            : "Submitted KYC applications will appear here."}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <th className="px-5 py-3.5">Organization</th>
              <th className="px-5 py-3.5">Registration</th>
              <th className="px-5 py-3.5">TIN</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Submitted</th>
              <th className="px-5 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {applications.map((application) => (
              <tr key={application.id} className="bg-white hover:bg-slate-50/80">
                <td className="px-5 py-4">
                  <p className="max-w-56 truncate text-sm font-semibold text-ink-900">
                    {application.organization.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatStatus(application.organization.organization_type)}
                  </p>
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">{application.registration_number}</td>
                <td className="px-5 py-4 text-sm text-slate-600">{application.tin}</td>
                <td className="px-5 py-4"><StatusBadge status={application.status} /></td>
                <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                  {formatDate(application.submitted_at)}
                </td>
                <td className="px-5 py-4 text-right">
                  <Link
                    to={`/admin/kyc/${application.id}`}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-ink-800 shadow-sm hover:bg-slate-50"
                  >
                    View
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-slate-200 md:hidden">
        {applications.map((application) => (
          <article key={application.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-ink-900">
                  {application.organization.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {formatStatus(application.organization.organization_type)}
                </p>
              </div>
              <StatusBadge status={application.status} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-slate-400">Registration</dt>
                <dd className="mt-1 font-semibold text-slate-700">{application.registration_number}</dd>
              </div>
              <div>
                <dt className="text-slate-400">TIN</dt>
                <dd className="mt-1 font-semibold text-slate-700">{application.tin}</dd>
              </div>
            </dl>
            <Link
              to={`/admin/kyc/${application.id}`}
              className="mt-5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-ink-800 shadow-sm"
            >
              View application
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
    </>
  );
}
