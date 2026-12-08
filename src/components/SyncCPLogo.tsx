interface SyncCPLogoProps {
  size?: number;
}

/**
 * Cute cyber-coder mascot character for SyncCP.
 */
export function SyncCPLogo({ size = 36 }: SyncCPLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-label="SyncCP mascot logo"
    >
      <defs>
        <linearGradient id="synccp-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      {/* Rounded badge */}
      <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#synccp-bg)" />
      {/* Antenna */}
      <line x1="20" y1="6.5" x2="20" y2="11" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="20" cy="5.8" r="2" fill="#18181B" />
      {/* Ears / Headphones */}
      <rect x="6.5" y="16" width="3.5" height="9" rx="1.7" fill="#18181B" />
      <rect x="30" y="16" width="3.5" height="9" rx="1.7" fill="#18181B" />
      {/* Character head */}
      <rect x="10" y="11" width="20" height="19" rx="7" fill="#18181B" />
      {/* Visor */}
      <rect x="12.5" y="15" width="15" height="8" rx="3.5" fill="#27272A" />
      {/* Expressive < > code eyes */}
      <path
        d="M17.2 17.3L14.8 19L17.2 20.7"
        fill="none"
        stroke="#FBBF24"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22.8 17.3L25.2 19L22.8 20.7"
        fill="none"
        stroke="#34D399"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Happy smile */}
      <path
        d="M17.2 25.5C18.5 26.8 21.5 26.8 22.8 25.5"
        fill="none"
        stroke="#F4F4F5"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}
