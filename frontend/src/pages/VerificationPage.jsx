import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  Clipboard,
  KeyRound,
  Link2,
  RefreshCw,
  Send,
} from "lucide-react";
import { Link } from "react-router";

import { getOnboardingState, getReadableApiError } from "../api/onboardingApi";
import {
  getVerificationApiError,
  getVerifications,
  issueVerificationToken,
  redeemVerificationToken,
} from "../api/verificationApi";
import OnboardingProgress from "../components/kyc/OnboardingProgress";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import Select from "../components/ui/Select";
import StatusBadge, { formatStatus } from "../components/ui/StatusBadge";

const purposeLabels = {
  DISTRIBUTOR_VERIFICATION: "Distributor verification",
  LOGISTICS_VERIFICATION: "Logistics verification",
};

function VerificationLoading() {
  return (
    <div className="space-y-6" aria-label="Loading business verification">
      <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

function EmptyRequirement({ organization, kyc }) {
  const needsOrganization = !organization;
  const kycPending = kyc && kyc.status !== "APPROVED";
  const to = needsOrganization ? "/organization" : "/kyc";
  const title = needsOrganization
    ? "Create your organization first"
    : kycPending
      ? "KYC approval is required"
      : "Submit KYC before verification";
  const description = needsOrganization
    ? "Business verification connects registered organizations, so an organization profile is required."
    : kycPending
      ? "Your business can enter the verification network after its KYC application is approved."
      : "Complete your business identity application before requesting a verification relationship.";

  return (
    <Card className="border-dashed p-8 text-center sm:p-12">
      <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-slate-100 text-ink-700">
        <Building2 className="size-6" aria-hidden="true" />
      </span>
      <h3 className="mt-5 text-lg font-semibold text-ink-900">{title}</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">{description}</p>
      <Link
        to={to}
        className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
      >
        {needsOrganization ? "Set up organization" : "View KYC"}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </Card>
  );
}

function RelationshipCard({ verification, organizationId }) {
  const isVerifier = verification.verifier_organization.id === organizationId;
  const counterpart = isVerifier
    ? verification.verified_organization
    : verification.verifier_organization;

  return (
    <li className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-success-50 text-success-600">
          <BadgeCheck className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
            {isVerifier ? "You verified" : "Verified by"}
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-ink-900">{counterpart.name}</p>
          <p className="mt-1 text-xs text-slate-500">
            {formatStatus(counterpart.organization_type)} / {formatStatus(verification.verification_type)}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
        <StatusBadge status={verification.status} />
        <p className="text-xs text-slate-400">
          {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
            new Date(verification.verified_at),
          )}
        </p>
      </div>
    </li>
  );
}

export default function VerificationPage() {
  const [organization, setOrganization] = useState(null);
  const [kyc, setKyc] = useState(null);
  const [verifications, setVerifications] = useState([]);
  const [recipientId, setRecipientId] = useState("");
  const [purpose, setPurpose] = useState("DISTRIBUTOR_VERIFICATION");
  const [redeemToken, setRedeemToken] = useState("");
  const [createdToken, setCreatedToken] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [issuing, setIssuing] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadState = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const state = await getOnboardingState();
      const relationships = state.organization ? await getVerifications() : [];
      setOrganization(state.organization);
      setKyc(state.kyc);
      setVerifications(relationships);
      if (state.organization?.organization_type === "DISTRIBUTOR") {
        setPurpose("LOGISTICS_VERIFICATION");
      }
      return state;
    } catch (requestError) {
      setError(getReadableApiError(requestError, "Unable to load verification information."));
      return null;
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const handleIssue = async (event) => {
    event.preventDefault();
    const parsedRecipientId = Number(recipientId);
    if (!Number.isInteger(parsedRecipientId) || parsedRecipientId < 1) {
      setError("Enter a valid recipient organization ID.");
      return;
    }

    setIssuing(true);
    setError("");
    setSuccess("");
    setCreatedToken(null);
    try {
      const token = await issueVerificationToken({
        recipient_organization_id: parsedRecipientId,
        purpose,
      });
      setCreatedToken(token);
      setRecipientId("");
      setSuccess("Verification token created. Share it securely with the recipient.");
    } catch (requestError) {
      setError(getVerificationApiError(requestError, "Unable to create a verification token."));
    } finally {
      setIssuing(false);
    }
  };

  const handleRedeem = async (event) => {
    event.preventDefault();
    const token = redeemToken.trim();
    if (!token) {
      setError("Enter the verification token you received.");
      return;
    }

    setRedeeming(true);
    setError("");
    setSuccess("");
    try {
      await redeemVerificationToken(token);
      setRedeemToken("");
      await loadState(false);
      setSuccess("Verification accepted. Your organization status has been updated.");
    } catch (requestError) {
      setError(getVerificationApiError(requestError, "Unable to redeem the verification token."));
    } finally {
      setRedeeming(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(createdToken.token);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Clipboard access was blocked. Select and copy the token manually.");
    }
  };

  if (loading) return <VerificationLoading />;

  const kycApproved = kyc?.status === "APPROVED";
  const canIssue =
    organization?.status === "ACTIVE" &&
    ["MANUFACTURER", "DISTRIBUTOR"].includes(organization?.organization_type);
  const needsVerification =
    organization?.status === "PENDING_VERIFICATION" &&
    ["DISTRIBUTOR", "LOGISTICS"].includes(organization?.organization_type);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-brand-600">Trade network trust</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
          Business verification
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          Establish a trusted operating relationship between approved organizations in the TRADA network.
        </p>
      </header>

      <OnboardingProgress organization={organization} kyc={kyc} />

      {success ? (
        <div className="rounded-lg border border-emerald-200 bg-success-50 px-4 py-3 text-sm text-emerald-800" role="status">
          {success}
        </div>
      ) : null}
      {error ? (
        <div className="flex flex-col gap-3 rounded-lg border border-red-200 bg-danger-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between" role="alert">
          <span>{error}</span>
          {organization ? (
            <Button variant="secondary" size="sm" onClick={() => loadState()}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Refresh
            </Button>
          ) : null}
        </div>
      ) : null}

      {!organization || !kycApproved ? (
        <EmptyRequirement organization={organization} kyc={kyc} />
      ) : (
        <>
          <section className="grid gap-6 lg:grid-cols-2" aria-label="Verification actions">
            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <KeyRound className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-ink-900">Accept verification</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      Redeem the one-time token sent by an eligible network partner.
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-5 sm:p-6">
                {needsVerification ? (
                  <form className="space-y-4" onSubmit={handleRedeem}>
                    <div className="space-y-2">
                      <label htmlFor="verification-token" className="block text-sm font-semibold text-ink-800">
                        Verification token
                      </label>
                      <textarea
                        id="verification-token"
                        rows="4"
                        value={redeemToken}
                        onChange={(event) => setRedeemToken(event.target.value)}
                        placeholder="Paste your verification token"
                        className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-3 font-mono text-sm text-ink-900 shadow-xs transition placeholder:font-sans placeholder:text-slate-400 focus:border-brand-500 focus:ring-3 focus:ring-brand-100 focus:outline-none"
                      />
                    </div>
                    <Button type="submit" loading={redeeming}>
                      <BadgeCheck className="size-4" aria-hidden="true" />
                      Accept verification
                    </Button>
                  </form>
                ) : (
                  <div className="rounded-lg border border-emerald-200 bg-success-50 p-4">
                    <div className="flex items-start gap-3">
                      <Check className="mt-0.5 size-5 shrink-0 text-success-600" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold text-emerald-900">No token required</p>
                        <p className="mt-1 text-sm leading-6 text-emerald-800">
                          {organization.status === "ACTIVE"
                            ? "Your organization is active in the network."
                            : "This organization type activates after KYC approval."}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink-700">
                    <Send className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-ink-900">Verify a partner</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      Issue a time-limited token to an approved organization awaiting verification.
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-5 sm:p-6">
                {canIssue ? (
                  <form className="space-y-4" onSubmit={handleIssue}>
                    <Input
                      id="recipient-organization-id"
                      label="Recipient organization ID"
                      type="number"
                      min="1"
                      step="1"
                      value={recipientId}
                      onChange={(event) => setRecipientId(event.target.value)}
                      hint="Ask the recipient for the ID shown on their organization profile."
                      placeholder="e.g. 24"
                    />
                    {organization.organization_type === "MANUFACTURER" ? (
                      <Select
                        id="verification-purpose"
                        label="Verification purpose"
                        value={purpose}
                        onChange={(event) => setPurpose(event.target.value)}
                      >
                        {Object.entries(purposeLabels).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </Select>
                    ) : null}
                    <Button type="submit" loading={issuing}>
                      <Link2 className="size-4" aria-hidden="true" />
                      Create token
                    </Button>
                  </form>
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-ink-800">Issuing is not available</p>
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      Only active manufacturers and distributors can verify eligible network partners.
                    </p>
                  </div>
                )}
              </div>
            </Card>
          </section>

          {createdToken ? (
            <Card className="border-brand-200 bg-brand-50 p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-brand-600 uppercase">One-time token</p>
                  <h3 className="mt-1 text-lg font-semibold text-ink-900">Share this token securely</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    It expires {new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(createdToken.expires_at))} and cannot be shown again.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={handleCopy}>
                  {copied ? <Check className="size-4" aria-hidden="true" /> : <Clipboard className="size-4" aria-hidden="true" />}
                  {copied ? "Copied" : "Copy token"}
                </Button>
              </div>
              <code className="mt-4 block overflow-x-auto rounded-lg border border-brand-200 bg-white p-4 text-sm text-ink-900">
                {createdToken.token}
              </code>
            </Card>
          ) : null}

          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Trust network</p>
                <h3 className="mt-1 text-lg font-semibold text-ink-900">Active relationships</h3>
              </div>
              <StatusBadge tone={verifications.length ? "success" : "neutral"}>
                {verifications.length} active
              </StatusBadge>
            </div>
            {verifications.length ? (
              <ul className="mt-5 space-y-3">
                {verifications.map((verification) => (
                  <RelationshipCard
                    key={verification.id}
                    verification={verification}
                    organizationId={organization.id}
                  />
                ))}
              </ul>
            ) : (
              <div className="mt-5 rounded-lg border border-dashed border-slate-300 px-5 py-8 text-center">
                <BadgeCheck className="mx-auto size-6 text-slate-400" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-ink-800">No active relationships yet</p>
                <p className="mt-1 text-sm text-slate-500">
                  Verified partner relationships will appear here.
                </p>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
