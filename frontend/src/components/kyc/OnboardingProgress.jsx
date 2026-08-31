import { Check, Circle, ShieldCheck, X } from "lucide-react";

import Card from "../ui/Card";

export default function OnboardingProgress({ organization, kyc }) {
  const hasOrganization = Boolean(organization);
  const hasKyc = Boolean(kyc);
  const isApproved = kyc?.status === "APPROVED";
  const isRejected = kyc?.status === "REJECTED";
  const isActive = organization?.status === "ACTIVE";
  const needsBusinessVerification = ["DISTRIBUTOR", "LOGISTICS"].includes(
    organization?.organization_type,
  );
  const verificationComplete = isActive || (isApproved && !needsBusinessVerification);

  const steps = [
    { label: "Account created", complete: true },
    { label: "Organization created", complete: hasOrganization },
    { label: "KYC submitted", complete: hasKyc },
    { label: "KYC approved", complete: isApproved, error: isRejected },
    {
      label:
        hasOrganization && !needsBusinessVerification
          ? "Verification not required"
          : "Business verification",
      complete: verificationComplete,
    },
    { label: "Active", complete: isActive },
  ];

  const currentIndex = steps.findIndex((step) => !step.complete);

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Onboarding</p>
          <h3 className="mt-1 text-base font-semibold text-ink-900">Organization readiness</h3>
        </div>
        <ShieldCheck className="size-5 text-slate-400" aria-hidden="true" />
      </div>

      <ol className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {steps.map((step, index) => {
          const isCurrent = index === currentIndex;
          const Icon = step.error ? X : step.complete ? Check : Circle;
          return (
            <li
              key={step.label}
              className={`rounded-lg border px-3 py-3 ${
                step.error
                  ? "border-red-200 bg-danger-50"
                  : isCurrent
                    ? "border-brand-200 bg-brand-50"
                    : step.complete
                      ? "border-emerald-200 bg-success-50"
                      : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
                    step.error
                      ? "bg-danger-600 text-white"
                      : step.complete
                        ? "bg-success-600 text-white"
                        : isCurrent
                          ? "bg-brand-600 text-white"
                          : "bg-slate-200 text-slate-500"
                  }`}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Step {index + 1}
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 font-semibold text-ink-800">{step.label}</p>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
