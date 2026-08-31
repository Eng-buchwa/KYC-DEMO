import { AlertTriangle, CalendarDays, CheckCircle2, Clock3, Download, FileCheck2 } from "lucide-react";

import Card from "../ui/Card";
import StatusBadge from "../ui/StatusBadge";

function formatDate(value) {
  if (!value) return "Not reviewed yet";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function statusMessage(kyc, organization) {
  if (kyc.status === "APPROVED" && organization.status === "PENDING_VERIFICATION") {
    return {
      icon: CheckCircle2,
      title: "KYC approved. Business verification is still required.",
      body: "Your organization is waiting for verification from an eligible trade partner before it becomes active.",
      style: "border-emerald-200 bg-success-50 text-emerald-900",
    };
  }
  if (kyc.status === "APPROVED") {
    return {
      icon: CheckCircle2,
      title: "Your KYC application has been approved.",
      body: "Your submitted business identity information passed review.",
      style: "border-emerald-200 bg-success-50 text-emerald-900",
    };
  }
  if (kyc.status === "REJECTED") {
    return {
      icon: AlertTriangle,
      title: "Your KYC application was rejected.",
      body: kyc.rejection_reason || "Contact support for more information about this decision.",
      style: "border-red-200 bg-danger-50 text-red-900",
    };
  }
  return {
    icon: Clock3,
    title: "Your KYC application is currently under review.",
    body: "An administrator will review the submitted registration details.",
    style: "border-amber-200 bg-warning-50 text-amber-900",
  };
}

export default function KYCStatusCard({ kyc, organization, onDownloadDocument, documentLoading }) {
  const message = statusMessage(kyc, organization);
  const MessageIcon = message.icon;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-slate-100 text-ink-700">
            <FileCheck2 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">KYC application</p>
            <h3 className="mt-0.5 text-lg font-semibold text-ink-900">Business identity review</h3>
          </div>
        </div>
        <StatusBadge status={kyc.status} className="self-start sm:self-auto" />
      </div>

      <div className="p-5 sm:p-6">
        <div className={`flex items-start gap-3 rounded-lg border px-4 py-4 ${message.style}`}>
          <MessageIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">{message.title}</p>
            <p className="mt-1 text-sm leading-6 opacity-80">{message.body}</p>
          </div>
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Registration number</dt>
            <dd className="mt-1 text-sm font-semibold text-ink-900">{kyc.registration_number}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Tax identification number</dt>
            <dd className="mt-1 text-sm font-semibold text-ink-900">{kyc.tin}</dd>
          </div>
          {kyc.tin_document ? (
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">TIN document</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-3 text-sm font-semibold text-ink-900">
                <span>{kyc.tin_document.original_filename}</span>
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
          <div className="flex gap-2">
            <CalendarDays className="mt-0.5 size-4 text-slate-400" aria-hidden="true" />
            <div>
              <dt className="text-xs text-slate-500">Submitted</dt>
              <dd className="mt-1 text-sm font-semibold text-ink-900">{formatDate(kyc.submitted_at)}</dd>
            </div>
          </div>
          <div className="flex gap-2">
            <CalendarDays className="mt-0.5 size-4 text-slate-400" aria-hidden="true" />
            <div>
              <dt className="text-xs text-slate-500">Reviewed</dt>
              <dd className="mt-1 text-sm font-semibold text-ink-900">{formatDate(kyc.reviewed_at)}</dd>
            </div>
          </div>
        </dl>
      </div>
    </Card>
  );
}
