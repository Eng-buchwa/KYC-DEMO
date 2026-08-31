import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { Link, useParams } from "react-router";

import {
  approveAdminKyc,
  downloadAdminTinDocument,
  getAdminApiError,
  getAdminKycApplication,
  rejectAdminKyc,
} from "../api/adminKycApi";
import { downloadBlob } from "../api/apiClient";
import ApproveKYCModal from "../components/admin/ApproveKYCModal";
import KYCDetails from "../components/admin/KYCDetails";
import RejectKYCModal from "../components/admin/RejectKYCModal";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import StatusBadge from "../components/ui/StatusBadge";

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading KYC application">
      <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

export default function AdminKYCDetailPage() {
  const { kycId } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [documentLoading, setDocumentLoading] = useState(false);
  const numericKycId = Number(kycId);
  const validKycId = Number.isInteger(numericKycId) && numericKycId > 0;

  const loadApplication = async (showLoading = true) => {
    if (!validKycId) {
      setError("The KYC application could not be found.");
      setLoading(false);
      return null;
    }
    if (showLoading) setLoading(true);
    setError("");
    try {
      const data = await getAdminKycApplication(numericKycId);
      setApplication(data);
      return data;
    } catch (requestError) {
      setError(getAdminApiError(requestError, "Unable to load the KYC application."));
      return null;
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    loadApplication();
  }, [kycId]);

  const refreshAfterAction = async () => {
    try {
      setApplication(await getAdminKycApplication(numericKycId));
    } catch {
      // The mutation response remains authoritative if the follow-up refresh fails.
    }
  };

  const handleApprove = async () => {
    setActionLoading(true);
    setError("");
    setSuccess("");
    try {
      setApplication(await approveAdminKyc(numericKycId));
      setModal(null);
      setSuccess("KYC approved successfully. Organization status was updated by the backend.");
      await refreshAfterAction();
    } catch (requestError) {
      setError(getAdminApiError(requestError, "Unable to approve the KYC application."));
      if (requestError.response?.status === 409) await loadApplication(false);
      setModal(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (reason) => {
    setActionLoading(true);
    setError("");
    setSuccess("");
    try {
      setApplication(await rejectAdminKyc(numericKycId, reason));
      setModal(null);
      setSuccess("KYC rejected successfully. The rejection reason has been recorded.");
      await refreshAfterAction();
    } catch (requestError) {
      setError(getAdminApiError(requestError, "Unable to reject the KYC application."));
      if (requestError.response?.status === 409) await loadApplication(false);
      setModal(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDocumentDownload = async () => {
    setDocumentLoading(true);
    setError("");
    try {
      const blob = await downloadAdminTinDocument(numericKycId);
      downloadBlob(blob, application.tin_document.original_filename);
    } catch (requestError) {
      setError(getAdminApiError(requestError, "Unable to download the TIN document."));
    } finally {
      setDocumentLoading(false);
    }
  };

  if (loading) return <DetailSkeleton />;

  if (!application) {
    return (
      <Card className="p-8 text-center">
        <ShieldCheck className="mx-auto size-8 text-slate-300" aria-hidden="true" />
        <h2 className="mt-4 text-lg font-semibold text-ink-900">Application unavailable</h2>
        <p className="mt-2 text-sm text-slate-500">{error || "The KYC application could not be found."}</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/admin/kyc"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-ink-800 shadow-sm"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Review queue
          </Link>
          {validKycId ? (
            <Button onClick={() => loadApplication()}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
          ) : null}
        </div>
      </Card>
    );
  }

  const reviewable = application.status === "UNDER_REVIEW";

  return (
    <div className="space-y-6">
      <Link to="/admin/kyc" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-ink-900">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to review queue
      </Link>

      <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold text-brand-600">KYC application #{application.id}</p>
            <StatusBadge status={application.status} />
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
            {application.organization.name}
          </h2>
          <p className="mt-2 text-sm text-slate-500">Review submitted organization identity information.</p>
        </div>

        {reviewable ? (
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="secondary" onClick={() => setModal("reject")}>
              <XCircle className="size-4" aria-hidden="true" />
              Reject KYC
            </Button>
            <Button onClick={() => setModal("approve")}>
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Approve KYC
            </Button>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
            Review completed. No further actions are available.
          </div>
        )}
      </header>

      {success ? (
        <div className="rounded-lg border border-emerald-200 bg-success-50 px-4 py-3 text-sm text-emerald-800" role="status">
          {success}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-lg border border-red-200 bg-danger-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      ) : null}

      <KYCDetails
        application={application}
        onDownloadDocument={handleDocumentDownload}
        documentLoading={documentLoading}
      />

      {modal === "approve" ? (
        <ApproveKYCModal
          application={application}
          loading={actionLoading}
          onClose={() => setModal(null)}
          onConfirm={handleApprove}
        />
      ) : null}
      {modal === "reject" ? (
        <RejectKYCModal
          application={application}
          loading={actionLoading}
          onClose={() => setModal(null)}
          onConfirm={handleReject}
        />
      ) : null}
    </div>
  );
}
