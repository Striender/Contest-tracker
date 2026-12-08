import { Platform } from '@/lib/contests/types';

interface PlatformLogoProps {
  platform: Platform | 'LinkedIn';
  size?: number;
}

export function PlatformLogo({ platform, size = 20 }: PlatformLogoProps) {
  switch (platform) {
    case 'Codeforces':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="9" width="5" height="12" rx="1.5" fill="#FACC15" />
          <rect x="9.5" y="3" width="5" height="18" rx="1.5" fill="#38BDF8" />
          <rect x="17" y="12" width="5" height="9" rx="1.5" fill="#F87171" />
        </svg>
      );
    case 'LeetCode':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M14.5 3.5L6.5 11.5C5.2 12.8 5.2 14.9 6.5 16.2L10.3 20C11.6 21.3 13.7 21.3 15 20L17.5 17.5"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M11 13.5H19.5"
            fill="none"
            stroke="#A1A1AA"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'CodeChef':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#7C2D12" stroke="#F97316" strokeWidth="1.6" />
          <text
            x="12"
            y="15.5"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="800"
            fill="#FED7AA"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            CC
          </text>
        </svg>
      );
    case 'AtCoder':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="12,3 21,20 3,20" fill="none" stroke="#D4D4D8" strokeWidth="2" />
          <line x1="7.5" y1="14.5" x2="16.5" y2="14.5" stroke="#F59E0B" strokeWidth="2" />
        </svg>
      );
    case 'GeeksforGeeks':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="8" cy="12" r="4.5" fill="none" stroke="#10B981" strokeWidth="2.2" />
          <circle cx="16" cy="12" r="4.5" fill="none" stroke="#10B981" strokeWidth="2.2" />
          <line x1="8" y1="12" x2="11" y2="12" stroke="#10B981" strokeWidth="2" />
          <line x1="13" y1="12" x2="16" y2="12" stroke="#10B981" strokeWidth="2" />
        </svg>
      );
    case 'HackerRank':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon
            points="12,2.5 20.5,7.25 20.5,16.75 12,21.5 3.5,16.75 3.5,7.25"
            fill="#16A34A"
          />
          <path
            d="M8.5 7.5V16.5M15.5 7.5V16.5M8.5 12H15.5"
            stroke="#FFFFFF"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'LinkedIn':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#0A66C2" />
          <circle cx="7.5" cy="8" r="1.4" fill="#FFFFFF" />
          <path
            d="M6.3 11V17.5M8.7 11V17.5M11.8 11V17.5M11.8 13.4C11.8 11.9 13.1 11 14.6 11C16.2 11 17.2 12 17.2 13.8V17.5"
            stroke="#FFFFFF"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}
