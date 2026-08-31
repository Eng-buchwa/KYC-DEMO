const sizes = {
  sm: "size-4 border-2",
  md: "size-7 border-2",
  lg: "size-10 border-3",
};

const tones = {
  brand: "border-brand-200 border-t-brand-600",
  current: "border-current/30 border-t-current",
  light: "border-white/30 border-t-white",
};

export default function Loader({ size = "md", tone = "brand", label = "Loading" }) {
  return (
    <span
      className={`inline-block animate-spin rounded-full ${sizes[size]} ${tones[tone]}`}
      role="status"
      aria-label={label}
    />
  );
}
