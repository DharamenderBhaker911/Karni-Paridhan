export default function Button({
  children,
  variant = "primary",
  type = "button",
  className = "",
  ...props
}) {
  const variantClasses = {
    primary: "btn-primary",
    ghost: "btn-ghost",
    wine:
      "inline-flex items-center justify-center gap-2 rounded-xl bg-[#7b1c3a] px-4 py-2.5 text-sm font-semibold text-[#fdf8f2] transition hover:bg-[#4e0f22] disabled:opacity-60",
    outline:
      "inline-flex items-center justify-center gap-2 rounded-xl border border-[#c49a3c]/50 bg-[#fffaf6] px-4 py-2.5 text-sm font-semibold text-[#7b1c3a] transition hover:bg-[#f5ebe0]",
  };

  return (
    <button
      type={type}
      className={`${variantClasses[variant] || variantClasses.primary} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
