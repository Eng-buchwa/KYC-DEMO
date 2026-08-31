import { useEffect, useState } from "react";
import { Building2, FilePlus2, RefreshCw } from "lucide-react";
import { Link } from "react-router";

import { downloadBlob } from "../api/apiClient";
import { downloadOwnTinDocument, getOnboardingState, getReadableApiError, submitKyc } from "../api/onboardingApi";
import KYCForm from "../components/kyc/KYCForm";
import KYCStatusCard from "../components/kyc/KYCStatusCard";
import OnboardingProgress from "../components/kyc/OnboardingProgress";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";

function KycLoading() {
  return (
    <div className="space-y-6" aria-label="Loading KYC information">
      <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
      <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
    </div>
  );
}

export default function KYCPage() {
  const [organization, setOrganization] = useState(null);
  const [kyc, setKyc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [documentLoading, setDocumentLoading] = useState(false);

  const loadState = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const state = await getOnboardingState();
      setOrganization(state.organization);
      setKyc(state.kyc);
      return state;
    } catch (requestError) {
      setError(getReadableApiError(requestError, "Unable to load KYC information."));
      return null;
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const handleDocumentDownload = async () => {
    setDocumentLoading(true);
    setError("");
    try {
      const blob = await downloadOwnTinDocument();
      downloadBlob(blob, kyc.tin_document.original_filename);
    } catch (requestError) {
      setError(getReadableApiError(requestError, "Unable to download the TIN document."));
    } finally {
      setDocumentLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await submitKyc(payload);
      await loadState(false);
      setSuccess("KYC application submitted successfully.");
    } catch (requestError) {
      if (requestError.response?.status === 409) {
        await loadState(false);
        setError("A KYC application already exists for this organization.");
      } else if (requestError.response?.status === 400) {
        setError("Create an organization before submitting KYC.");
      } else {
        setError(getReadableApiError(requestError, "Unable to submit the KYC application."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <KycLoading />;

  if (error && !organization && !kyc) {
    return (
      <Card className="p-8 text-center">
        <RefreshCw className="mx-auto size-7 text-slate-400" aria-hidden="true" />
        <h2 className="mt-4 text-lg font-semibold text-ink-900">KYC data unavailable</h2>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <Button className="mt-5" variant="secondary" onClick={() => loadState()}>
          Try again
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-brand-600">Compliance onboarding</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
          Know Your Customer
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          Submit and track the registered identity details used to verify your business.
        </p>
      </header>

      <OnboardingProgress organization={organization} kyc={kyc} />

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

      {!organization ? (
        <Card className="border-dashed p-8 text-center sm:p-12">
          <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-slate-100 text-ink-700">
            <Building2 className="size-6" aria-hidden="true" />
          </span>
          <h3 className="mt-5 text-lg font-semibold text-ink-900">Organization required</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            You must create your organization before submitting KYC.
          </p>
          <Link
            to="/organization"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
          >
            Create organization
          </Link>
        </Card>
      ) : kyc ? (
        <KYCStatusCard
          kyc={kyc}
          organization={organization}
          onDownloadDocument={handleDocumentDownload}
          documentLoading={documentLoading}
        />
      ) : (
        <Card className="p-5 sm:p-6">
          <div className="mb-6 flex items-start gap-3 border-b border-slate-200 pb-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink-700">
              <FilePlus2 className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-lg font-semibold text-ink-900">Submit KYC application</h3>
              <p className="mt-1 text-sm text-slate-500">
                Applying for <span className="font-semibold text-ink-800">{organization.name}</span>
              </p>
            </div>
          </div>
          <KYCForm onSubmit={handleSubmit} submitting={submitting} />
        </Card>
      )}
    </div>
  );
}
