import { ArrowLeft, Building2 } from "lucide-react";
import { Link } from "react-router";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
      <div className="max-w-md text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-ink-900 text-white">
          <Building2 className="size-5" aria-hidden="true" />
        </span>
        <p className="mt-8 text-sm font-semibold tracking-widest text-brand-600 uppercase">404</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink-900">
          Page not found
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          The page you requested does not exist or is not available in this phase.
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-ink-800 shadow-sm transition-colors hover:bg-slate-50"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Return to TRADA
        </Link>
      </div>
    </main>
  );
}
