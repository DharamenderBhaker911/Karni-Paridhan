export default function Badge({ children, tone = "gold", className = "" }) {
  const toneStyles = {
    gold: "bg-[#f7e9c4] text-[#7b1c3a] border border-[#c49a3c]/40",
    wine: "bg-[#7b1c3a] text-[#fdf8f2]",
    success: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    neutral: "bg-[#f5ebe0] text-[#3d2430] border border-[#c49a3c]/25",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
        toneStyles[tone] || toneStyles.gold
      } ${className}`.trim()}
    >
      {children}
    </span>
  );
}
