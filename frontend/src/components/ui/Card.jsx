export default function Card({ children, className = "", as: Component = "div" }) {
  return (
    <Component
      className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      {children}
    </Component>
  );
}
