import { AlertCircle, X } from "lucide-react";

import Button from "../ui/Button";

export default function ApproveKYCModal({ application, loading, onClose, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4" role="presentation">
      <section
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="approve-title"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <AlertCircle className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="approve-title" className="text-base font-semibold text-ink-900">Approve KYC</h2>
              <p className="mt-1 text-sm text-slate-500">Confirm this review decision.</p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
            onClick={onClose}
            disabled={loading}
            aria-label="Close approval dialog"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="px-5 py-5">
          <p className="text-sm leading-6 text-slate-600">
            Approve KYC for <span className="font-semibold text-ink-900">{application.organization.name}</span>?
            The backend will determine the organization&apos;s resulting activation status.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button onClick={onConfirm} loading={loading}>
            {loading ? "Approving..." : "Approve KYC"}
          </Button>
        </div>
      </section>
    </div>
  );
}
