import { Building2, CheckCircle2, Network, ShieldCheck } from "lucide-react";
import { Outlet } from "react-router";

const capabilities = [
  { icon: ShieldCheck, label: "Verified business identities" },
  { icon: Network, label: "Trusted trade relationships" },
  { icon: CheckCircle2, label: "Clear compliance workflows" },
];

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(520px,0.95fr)]">
      <section className="auth-grid relative hidden min-h-screen overflow-hidden bg-ink-900 px-12 py-10 text-white lg:flex lg:flex-col xl:px-20 xl:py-14">
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg border border-white/15 bg-white/10">
            <Building2 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-bold tracking-[0.18em]">TRADA</p>
            <p className="text-xs text-slate-400">TRADE NETWORK ACCESS</p>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-xl py-16">
          <p className="mb-5 text-sm font-semibold tracking-[0.16em] text-blue-300 uppercase">
            Built for trusted commerce
          </p>
          <h1 className="max-w-lg text-4xl leading-tight font-semibold tracking-tight xl:text-5xl">
            Confidence across every business connection.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-300 xl:text-lg">
            Establish verified identities and accountable relationships across your
            trade network from one secure workspace.
          </p>

          <div className="mt-10 grid gap-4">
            {capabilities.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 text-sm text-slate-200">
                <span className="flex size-8 items-center justify-center rounded-md bg-white/8 text-blue-300">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                {label}
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Secure identity infrastructure for modern trade operations.
        </p>
        <div className="absolute right-[-12%] bottom-[-15%] size-96 rounded-full border border-blue-400/10" />
        <div className="absolute right-[-5%] bottom-[-8%] size-64 rounded-full border border-blue-400/10" />
      </section>

      <main className="flex min-h-screen flex-col bg-slate-50">
        <div className="flex items-center gap-3 px-5 py-5 lg:hidden">
          <span className="flex size-9 items-center justify-center rounded-lg bg-ink-900 text-white">
            <Building2 className="size-4" aria-hidden="true" />
          </span>
          <p className="font-bold tracking-[0.15em] text-ink-900">TRADA</p>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
