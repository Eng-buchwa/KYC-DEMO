import { Building2, Download, FileCheck2, UserCheck } from "lucide-react";

import Card from "../ui/Card";
import StatusBadge, { formatStatus } from "../ui/StatusBadge";

function formatDate(value) {
  if (!value) return "Not available";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function Detail({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-ink-900">{value}</dd>
    </div>
  );
}

export default function KYCDetails({ application, onDownloadDocument, documentLoading }) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <Building2 className="size-5 text-slate-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink-900">Organization information</h2>
        </div>
        <dl className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
          <Detail label="Organization name" value={application.organization.name} />
          <Detail label="Organization type" value={formatStatus(application.organization.organization_type)} />
          <Detail label="Organization status" value={<StatusBadge status={application.organization.status} />} />
          <Detail label="Organization ID" value={`#${application.organization.id}`} />
        </dl>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <FileCheck2 className="size-5 text-slate-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink-900">KYC information</h2>
        </div>
        <dl className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
          <Detail label="Registration number" value={application.registration_number} />
          <Detail label="TIN" value={application.tin} />
          <Detail label="KYC status" value={<StatusBadge status={application.status} />} />
          <Detail label="Application ID" value={`#${application.id}`} />
          <Detail label="Submitted" value={formatDate(application.submitted_at)} />
          <Detail label="Reviewed" value={formatDate(application.reviewed_at)} />
          {application.tin_document ? (
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">TIN document</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-3 text-sm font-semibold text-ink-900">
                <span>{application.tin_document.original_filename}</span>
                <button
                  type="button"
                  onClick={onDownloadDocument}
                  disabled={documentLoading}
                  className="inline-flex items-center gap-1.5 text-brand-600 hover:text-brand-700 disabled:opacity-50"
                >
                  <Download className="size-4" aria-hidden="true" />
                  {documentLoading ? "Downloading..." : "Download"}
                </button>
              </dd>
            </div>
          ) : null}
        </dl>
      </Card>

      {(application.reviewed_by || application.rejection_reason) ? (
        <Card className="overflow-hidden xl:col-span-2">
          <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
            <UserCheck className="size-5 text-slate-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink-900">Review outcome</h2>
          </div>
          <dl className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
            <Detail
              label="Reviewer"
              value={application.reviewed_by ? `Administrator #${application.reviewed_by}` : "Not available"}
            />
            <Detail label="Review date" value={formatDate(application.reviewed_at)} />
            {application.rejection_reason ? (
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Rejection reason</dt>
                <dd className="mt-2 rounded-lg border border-red-200 bg-danger-50 px-4 py-3 text-sm leading-6 text-red-800">
                  {application.rejection_reason}
                </dd>
              </div>
            ) : null}
          </dl>
        </Card>
      ) : null}
    </div>
  );
}
