import { useEffect, useState } from "react";
import { Building2, Plus, RefreshCw } from "lucide-react";

import {
  createOrganization,
  getOnboardingState,
  getReadableApiError,
} from "../api/onboardingApi";
import OnboardingProgress from "../components/kyc/OnboardingProgress";
import OrganizationCard from "../components/organization/OrganizationCard";
import OrganizationForm from "../components/organization/OrganizationForm";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";

function OrganizationLoading() {
  return (
    <div className="space-y-6" aria-label="Loading organization">
      <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
      <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
    </div>
  );
}

export default function OrganizationPage() {
  const [organization, setOrganization] = useState(null);
  const [kyc, setKyc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadState = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const state = await getOnboardingState();
      setOrganization(state.organization);
      setKyc(state.kyc);
      return state;
    } catch (requestError) {
      setError(getReadableApiError(requestError, "Unable to load organization information."));
      return null;
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const handleCreate = async (payload) => {
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await createOrganization(payload);
      await loadState(false);
      setShowForm(false);
      setSuccess("Organization created successfully. Continue with KYC when ready.");
    } catch (requestError) {
      if (requestError.response?.status === 409) {
        await loadState(false);
        setError("An organization already exists for this account.");
      } else {
        setError(getReadableApiError(requestError, "Unable to create the organization."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <OrganizationLoading />;

  if (error && !organization && !showForm) {
    return (
      <Card className="p-8 text-center">
        <RefreshCw className="mx-auto size-7 text-slate-400" aria-hidden="true" />
        <h2 className="mt-4 text-lg font-semibold text-ink-900">Organization data unavailable</h2>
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
        <p className="text-sm font-semibold text-brand-600">Business profile</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
          Organization
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          Establish the registered business identity associated with your TRADA account.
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

      {organization ? (
        <OrganizationCard organization={organization} />
      ) : showForm ? (
        <Card className="p-5 sm:p-6">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-ink-900">Create organization</h3>
            <p className="mt-1 text-sm text-slate-500">
              Use the registered business name and primary function in the trade network.
            </p>
          </div>
          <OrganizationForm
            onSubmit={handleCreate}
            onCancel={() => setShowForm(false)}
            submitting={submitting}
          />
        </Card>
      ) : (
        <Card className="border-dashed p-8 text-center sm:p-12">
          <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-slate-100 text-ink-700">
            <Building2 className="size-6" aria-hidden="true" />
          </span>
          <h3 className="mt-5 text-lg font-semibold text-ink-900">Create your organization profile</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            An organization is required before you can submit business identity information for KYC review.
          </p>
          <Button className="mt-6" onClick={() => setShowForm(true)}>
            <Plus className="size-4" aria-hidden="true" />
            Create organization
          </Button>
        </Card>
      )}
    </div>
  );
}
