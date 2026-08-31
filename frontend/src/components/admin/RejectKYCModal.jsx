import { useState } from "react";
import { MessageSquareWarning, X } from "lucide-react";

import Button from "../ui/Button";

export default function RejectKYCModal({ application, loading, onClose, onConfirm }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setError("A rejection reason is required.");
      return;
    }
    onConfirm(trimmedReason);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4" role="presentation">
      <section
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reject-title"
      >
        <form onSubmit={handleSubmit}>
          <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
            <div className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-danger-50 text-danger-600">
                <MessageSquareWarning className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="reject-title" className="text-base font-semibold text-ink-900">Reject KYC</h2>
                <p className="mt-1 text-sm text-slate-500">{application.organization.name}</p>
              </div>
            </div>
            <button
              type="button"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              onClick={onClose}
              disabled={loading}
              aria-label="Close rejection dialog"
            >
              <X className="size-5" />
            </button>
          </div>
          <div className="px-5 py-5">
            <label htmlFor="rejection-reason" className="block text-sm font-semibold text-ink-800">
              Reason for rejection
            </label>
            <textarea
              id="rejection-reason"
              rows={4}
              maxLength={1000}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setError("");
              }}
              placeholder="Explain why the submitted information could not be verified."
              className={`mt-2 w-full resize-none rounded-lg border bg-white px-3.5 py-3 text-sm text-ink-900 shadow-xs placeholder:text-slate-400 focus:border-brand-500 focus:ring-3 focus:ring-brand-100 focus:outline-none ${
                error ? "border-danger-600" : "border-slate-300"
              }`}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "rejection-reason-error" : undefined}
              disabled={loading}
            />
            <div className="mt-1 flex justify-between gap-3">
              {error ? (
                <p id="rejection-reason-error" className="text-sm text-danger-600" role="alert">{error}</p>
              ) : <span />}
              <p className="text-xs text-slate-400">{reason.length}/1000</p>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
            <Button type="submit" variant="danger" loading={loading}>
              {loading ? "Rejecting..." : "Reject KYC"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
