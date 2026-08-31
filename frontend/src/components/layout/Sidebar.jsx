import {
  BadgeCheck,
  Building2,
  ClipboardCheck,
  LayoutDashboard,
  ShieldCheck,
  X,
} from "lucide-react";
import { NavLink } from "react-router";

const mainItems = [
  { label: "Overview", icon: LayoutDashboard, to: "/dashboard", available: true },
  { label: "Organization", icon: Building2, to: "/organization", available: true },
  { label: "KYC", icon: ClipboardCheck, to: "/kyc", available: true },
  { label: "Verification", icon: BadgeCheck, to: "/verification", available: true },
];

export default function Sidebar({ open, onClose, role }) {
  const items =
    role === "ADMIN"
      ? [
          ...mainItems,
          { label: "Admin KYC", icon: ShieldCheck, to: "/admin/kyc", available: true },
        ]
      : mainItems;

  return (
    <>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/45 lg:hidden"
          aria-label="Close navigation"
          onClick={onClose}
        />
      ) : null}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-18 items-center justify-between border-b border-slate-200 px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-ink-900 text-white">
              <Building2 className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-bold tracking-[0.14em] text-ink-900">TRADA</p>
              <p className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                Network console
              </p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-md p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
            onClick={onClose}
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-6" aria-label="Primary navigation">
          <p className="mb-3 px-3 text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
            Workspace
          </p>
          <ul className="space-y-1">
            {items.map(({ label, icon: Icon, to, available }) => (
              <li key={label}>
                {available ? (
                  <NavLink
                    to={to}
                    end={to !== "/admin/kyc"}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-brand-50 text-brand-700"
                          : "text-slate-600 hover:bg-slate-50 hover:text-ink-900"
                      }`
                    }
                  >
                    <Icon className="size-[18px]" aria-hidden="true" />
                    {label}
                  </NavLink>
                ) : (
                  <div
                    className="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-400"
                    aria-disabled="true"
                  >
                    <Icon className="size-[18px]" aria-hidden="true" />
                    <span>{label}</span>
                    <span className="ml-auto text-[9px] font-bold tracking-wider text-slate-400 uppercase">
                      Soon
                    </span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="rounded-lg bg-slate-50 px-3 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span className="size-2 rounded-full bg-success-600" />
              API connected
            </div>
            <p className="mt-1 text-[11px] text-slate-400">TRADA KYC Demo</p>
          </div>
        </div>
      </aside>
    </>
  );
}
