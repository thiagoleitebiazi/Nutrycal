import { useId } from "react";

export default function Logo({ size = 40, className = "" }) {
  const gradId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} role="img" aria-label="NutryCal">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill={`url(#${gradId})`} />
      <circle cx="20" cy="20" r="15.5" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2.5" strokeDasharray="72 100" strokeLinecap="round" transform="rotate(-90 20 20)" />
      <text x="20" y="27" textAnchor="middle" fontFamily="Manrope, ui-sans-serif, system-ui" fontWeight="800" fontSize="18" fill="#ffffff">N</text>
    </svg>
  );
}
