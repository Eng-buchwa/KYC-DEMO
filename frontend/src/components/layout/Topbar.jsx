import { LogOut, Menu } from "lucide-react";

import Button from "../ui/Button";

export default function Topbar({ title, user, onMenuClick, onLogout }) {
  return (
    <header className="sticky top-0 z-20 flex h-18 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation"
          onClick={onMenuClick}
        >
          <Menu className="size-5" />
        </button>
        <div>
          <p className="text-xs font-medium text-slate-400">Workspace</p>
          <h1 className="text-base font-semibold text-ink-900 sm:text-lg">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <div className="hidden text-right sm:block">
          <p className="max-w-52 truncate text-sm font-semibold text-ink-900">
            {user.email}
          </p>
          <p className="text-xs text-slate-400">{user.role}</p>
        </div>
        <span className="flex size-9 items-center justify-center rounded-full bg-ink-900 text-xs font-bold text-white">
          {user.email.slice(0, 1).toUpperCase()}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="px-2 sm:px-3"
          onClick={onLogout}
          aria-label="Log out"
        >
          <LogOut className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Log out</span>
        </Button>
      </div>
    </header>
  );
}
