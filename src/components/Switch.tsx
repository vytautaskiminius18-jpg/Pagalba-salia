"use client";

export function Switch({ on, label, sub, onChange, disabled }: { on: boolean; label: string; sub?: string; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex min-h-16 items-center justify-between gap-4 px-4 py-2">
      <span>
        <span className="block text-[19px] font-bold">{label}</span>
        {sub && <span className="block text-[15px] text-muted">{sub}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!on)}
        className={`relative h-8 w-14 shrink-0 rounded-full transition disabled:opacity-50 ${on ? "bg-brand" : "bg-line"}`}
      >
        <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-7" : "left-1"}`} />
      </button>
    </div>
  );
}
