import { useEffect, useState } from "react";
import { AlertTriangle, Building2, ClipboardCheck, RefreshCw, ShieldCheck } from "lucide-react";
import { Link, useLocation } from "react-router";

import { getOnboardingState, getReadableApiError } from "../api/onboardingApi";
import OnboardingProgress from "../components/kyc/OnboardingProgress";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import StatusBadge, { formatStatus } from "../components/ui/StatusBadge";
import { useAuth } from "../context/AuthContext";

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading dashboard">
      <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [organization, setOrganization] = useState(null);
  const [kyc, setKyc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadState = async () => {
    setLoading(true);
    setError("");
    try {
      const state = await getOnboardingState();
      setOrganization(state.organization);
      setKyc(state.kyc);
    } catch (requestError) {
      setError(getReadableApiError(requestError, "Unable to load onboarding status."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  if (loading) return <DashboardSkeleton />;

  const cards = [
    {
      label: "Organization status",
      value: organization ? <StatusBadge status={organization.status} /> : "Not created",
      helper: organization ? organization.name : "Create a business profile",
      icon: Building2,
      to: "/organization",
    },
    {
      label: "KYC status",
      value: kyc ? <StatusBadge status={kyc.status} /> : "Not submitted",
      helper: kyc ? "Business identity application" : "Complete organization setup first",
      icon: ClipboardCheck,
      to: "/kyc",
    },
    {
      label: "Organization type",
      value: organization ? formatStatus(organization.organization_type) : "Not selected",
      helper: "Trade network function",
      icon: Building2,
    },
    {
      label: "Account role",
      value: user.role,
      helper: user.email,
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-brand-600">Workspace overview</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
            Welcome back
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Review your organization onboarding and business identity status.
          </p>
        </div>
      </section>

      {location.state?.accessDenied ? (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-warning-50 px-4 py-3 text-sm text-amber-900" role="alert">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Administrator access required</p>
            <p className="mt-0.5 text-amber-800">
              Your account does not have permission to open that page.
            </p>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="flex flex-col gap-3 rounded-lg border border-red-200 bg-danger-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between" role="alert">
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={loadState}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : null}

      <OnboardingProgress organization={organization} kyc={kyc} />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" aria-label="Onboarding summary">
        {cards.map(({ label, value, helper, icon: Icon, to }) => (
          <Card key={label} className="flex flex-col p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                  {label}
                </p>
                <div className="mt-3 truncate text-sm font-semibold text-ink-900">{value}</div>
                <p className="mt-2 truncate text-xs text-slate-500" title={helper}>{helper}</p>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink-700">
                <Icon className="size-5" aria-hidden="true" />
              </span>
            </div>
            {to ? (
              <Link className="mt-5 text-xs font-semibold text-brand-600 hover:text-brand-700" to={to}>
                View details
              </Link>
            ) : null}
          </Card>
        ))}
      </section>
    </div>
  );
}
