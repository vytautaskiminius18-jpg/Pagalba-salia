/** Bright welcome illustration for sign-in and onboarding: two neighbours' hands holding a heart over a sunny street. */
export function HelpingHeartArt({ className = "" }: { className?: string }) {
  return (
    <div className={`overflow-hidden rounded-3xl bg-[#ffe7a8] ${className}`}>
      <svg
        viewBox="0 0 354 170"
        className="block h-[170px] w-full"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="Dvi kaimynų rankos laiko širdį virš saulėtos gatvės"
      >
        {/* sun and rays */}
        <circle cx="177" cy="118" r="70" fill="#ffd23f" />
        <circle cx="177" cy="118" r="46" fill="#ffe680" />
        <g stroke="#ffc21a" strokeWidth="6" strokeLinecap="round">
          <path d="M177 22v14M110 50l10 10M244 50l-10 10M80 112h14M260 112h14" />
        </g>
        {/* street of houses */}
        <path d="M0 150h354v20H0z" fill="#4fa44a" />
        <rect x="14" y="112" width="40" height="38" fill="#fff4d6" />
        <path d="M9 114l25-20 25 20z" fill="#d93a2b" />
        <rect x="28" y="128" width="11" height="22" fill="#1d2a6b" />
        <rect x="62" y="122" width="30" height="28" fill="#fde7da" />
        <path d="M58 124l19-15 19 15z" fill="#1d5fd1" />
        <rect x="290" y="110" width="44" height="40" fill="#e6f0e1" />
        <path d="M285 112l27-22 27 22z" fill="#9b6fb0" />
        <rect x="305" y="126" width="12" height="24" fill="#d93a2b" />
        <circle cx="270" cy="128" r="14" fill="#3b8f3a" />
        <rect x="267" y="138" width="6" height="12" fill="#7a4b2a" />
        {/* arms reaching in from both sides, palms cupped under the heart */}
        <path d="M-6 182L120 126" stroke="#1c5d63" strokeWidth="28" strokeLinecap="round" />
        <ellipse cx="146" cy="120" rx="30" ry="13" fill="#e8b48a" transform="rotate(-18 146 120)" />
        <ellipse cx="160" cy="104" rx="6" ry="11" fill="#e8b48a" transform="rotate(25 160 104)" />
        <path d="M360 182L234 126" stroke="#f08a24" strokeWidth="28" strokeLinecap="round" />
        <ellipse cx="208" cy="120" rx="30" ry="13" fill="#c98a5e" transform="rotate(18 208 120)" />
        <ellipse cx="194" cy="104" rx="6" ry="11" fill="#c98a5e" transform="rotate(-25 194 104)" />
        {/* heart held between the hands */}
        <path d="M177 108c-22-14-34-26-34-40a17 17 0 0 1 34-6 17 17 0 0 1 34 6c0 14-12 26-34 40z" fill="#d93a2b" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
        <path d="M160 66a8 8 0 0 1 8-6" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" />
        {/* sparkles */}
        <g fill="#1d5fd1">
          <path d="M120 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
          <path d="M236 26l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
        </g>
      </svg>
    </div>
  );
}
