export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="var(--brand)" />
      {/* a house whose roof is two joined hands, with a heart inside */}
      <path d="M14 31 L32 16 L50 31" fill="none" stroke="var(--on-brand)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 29 V47 a3 3 0 0 0 3 3 H42 a3 3 0 0 0 3-3 V29" fill="none" stroke="var(--on-brand)" strokeWidth="5" strokeLinecap="round" />
      <path d="M32 45 c-6-4.2-8.5-7-8.5-10.2 a4.3 4.3 0 0 1 8.5-1.6 a4.3 4.3 0 0 1 8.5 1.6 c0 3.2-2.5 6-8.5 10.2z" fill="var(--on-brand)" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="text-[19px] font-bold tracking-tight text-ink">Pagalba šalia</span>
    </span>
  );
}
