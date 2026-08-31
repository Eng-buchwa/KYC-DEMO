import { useDeferredValue, useEffect, useState } from "react";
import { RefreshCw, Search } from "lucide-react";

import {
  getAdminApiError,
  getAdminKycApplications,
} from "../api/adminKycApi";
import AdminStats from "../components/admin/AdminStats";
import KYCAdminTable from "../components/admin/KYCAdminTable";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";

const filters = [
  ["ALL", "All"],
  ["UNDER_REVIEW", "Under Review"],
  ["APPROVED", "Approved"],
  ["REJECTED", "Rejected"],
];

function AdminListSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading KYC applications">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
    </div>
  );
}

export default function AdminKYCPage() {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const deferredSearch = useDeferredValue(search.trim().toLowerCase());

  const loadApplications = async () => {
    setLoading(true);
    setError("");
    try {
      setApplications(await getAdminKycApplications());
    } catch (requestError) {
      setError(getAdminApiError(requestError, "Unable to load KYC applications."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  if (loading) return <AdminListSkeleton />;

  const filteredApplications = [...applications]
    .reverse()
    .filter((application) => statusFilter === "ALL" || application.status === statusFilter)
    .filter((application) => {
      if (!deferredSearch) return true;
      return [
        application.organization.name,
        application.registration_number,
        application.tin,
      ].some((value) => value.toLowerCase().includes(deferredSearch));
    });

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand-600">Operations console</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
            KYC review queue
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Review submitted business identity applications and record decisions.
          </p>
        </div>
        <Button variant="secondary" onClick={loadApplications}>
          <RefreshCw className="size-4" aria-hidden="true" />
          Refresh
        </Button>
      </header>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-danger-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      ) : null}

      <AdminStats applications={applications} />

      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by KYC status">
              {filters.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatusFilter(value)}
                  className={`h-9 rounded-lg px-3 text-sm font-semibold transition-colors ${
                    statusFilter === value
                      ? "bg-ink-900 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="relative w-full xl:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search organization, registration, or TIN"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-ink-900 shadow-xs placeholder:text-slate-400 focus:border-brand-500 focus:ring-3 focus:ring-brand-100 focus:outline-none"
                aria-label="Search KYC applications"
              />
            </div>
          </div>
        </div>
        <KYCAdminTable
          applications={filteredApplications}
          hasFilters={statusFilter !== "ALL" || Boolean(deferredSearch)}
        />
      </Card>
    </div>
  );
}
