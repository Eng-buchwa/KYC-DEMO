import { forwardRef } from "react";

const Input = forwardRef(function Input(
  {
    id,
    label,
    error,
    hint,
    className = "",
    inputClassName = "",
    endAdornment,
    ...props
  },
  ref,
) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={`space-y-2 ${className}`}>
      {label ? (
        <label htmlFor={id} className="block text-sm font-semibold text-ink-800">
          {label}
        </label>
      ) : null}
      <div className="relative">
        <input
          ref={ref}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-ink-900 shadow-xs transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-3 focus:ring-brand-100 focus:outline-none disabled:bg-slate-100 ${
            error ? "border-danger-600" : "border-slate-300"
          } ${endAdornment ? "pr-11" : ""} ${inputClassName}`}
          {...props}
        />
        {endAdornment ? (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2">
            {endAdornment}
          </div>
        ) : null}
      </div>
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

export default Input;
