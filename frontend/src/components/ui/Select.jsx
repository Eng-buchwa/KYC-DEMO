import { forwardRef } from "react";

const Select = forwardRef(function Select(
  { id, label, error, hint, className = "", children, ...props },
  ref,
) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={`space-y-2 ${className}`}>
      <label htmlFor={id} className="block text-sm font-semibold text-ink-800">
        {label}
      </label>
      <select
        ref={ref}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-ink-900 shadow-xs transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100 focus:outline-none ${
          error ? "border-danger-600" : "border-slate-300"
        }`}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
});

export default Select;
