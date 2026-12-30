export function LoopXLogo() {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="10" fill="#0A2558" />
        <ellipse
          cx="20"
          cy="20"
          rx="13.5"
          ry="7.5"
          transform="rotate(-32 20 20)"
          stroke="#F57C00"
          strokeWidth="2.4"
        />
        <ellipse
          cx="20"
          cy="20"
          rx="13.5"
          ry="7.5"
          transform="rotate(32 20 20)"
          stroke="#DAE2FF"
          strokeWidth="2.2"
          strokeOpacity="0.9"
        />
        <circle cx="20" cy="20" r="3.4" fill="#FFFFFF" />
        <circle cx="30.5" cy="13.5" r="2.2" fill="#F57C00" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-display font-extrabold text-[18px] tracking-[-0.02em] text-brand-navy">
          Loop<span className="text-brand-orange">X</span>
        </span>
        <span className="font-label text-[11px] font-semibold text-light-on-surface-variant tracking-[0.06em] mt-0.5">
          PAYROLL
        </span>
      </span>
    </span>
  );
}
