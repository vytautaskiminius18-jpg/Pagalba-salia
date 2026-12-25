/** App mark: the photo of two helping hands over the village, with a small house-and-heart badge. */
export function LogoMark({ size = 36 }: { size?: number }) {
  const badge = Math.round(size * 0.46);
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }} aria-hidden="true">
      <img
        src="/brand/logo-photo.jpg"
        alt=""
        width={size}
        height={size}
        className="block h-full w-full object-cover"
        style={{ borderRadius: size * 0.28 }}
      />
      <span
        className="absolute grid place-items-center bg-[#1c5d63]"
        style={{ width: badge, height: badge, right: -size * 0.08, bottom: -size * 0.08, borderRadius: badge * 0.3, boxShadow: "0 0 0 2px var(--bg)" }}
      >
        <svg width="66%" height="66%" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
          <path d="M12 17s-3-1.8-3-3.6A1.6 1.6 0 0 1 12 13a1.6 1.6 0 0 1 3 .4c0 1.8-3 3.6-3 3.6z" fill="#fff" />
        </svg>
      </span>
    </span>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="max-w-20 text-[17px] leading-[1.1] font-bold tracking-tight text-ink sm:max-w-none sm:text-[19px]">Pagalba šalia</span>
    </span>
  );
}
