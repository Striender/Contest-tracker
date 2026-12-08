import { Platform } from '@/lib/contests/types';

interface PlatformLogoProps {
  platform: Platform | 'LinkedIn';
  size?: number;
}

export function PlatformLogo({ platform, size = 24 }: PlatformLogoProps) {
  switch (platform) {
    case 'Codeforces':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2.5" y="9" width="4.8" height="12" rx="1.4" fill="#FACC15" />
          <rect x="9.6" y="3.5" width="4.8" height="17.5" rx="1.4" fill="#0EA5E9" />
          <rect x="16.7" y="11.5" width="4.8" height="9.5" rx="1.4" fill="#EF4444" />
        </svg>
      );
    case 'LeetCode':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M14.5 3.8L6.5 11.8C5.2 13.1 5.2 15.2 6.5 16.5L10.3 20.3C11.6 21.6 13.7 21.6 15 20.3L17.6 17.7"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M11.2 13.8H19.8"
            fill="none"
            stroke="#9CA3AF"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'CodeChef':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M7.5 14.5V11.8C5.6 11.5 4.5 9.9 4.8 8.1C5.1 6.4 6.6 5.3 8.3 5.6C9 4.1 10.4 3.2 12 3.2C13.6 3.2 15 4.1 15.7 5.6C17.4 5.3 18.9 6.4 19.2 8.1C19.5 9.9 18.4 11.5 16.5 11.8V14.5H7.5Z"
            fill="#E5E7EB"
            stroke="#9CA3AF"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect x="7.5" y="14.5" width="9" height="2.6" rx="0.8" fill="#DC2626" />
          <path
            d="M8.5 19C10 20.4 14 20.4 15.5 19"
            fill="none"
            stroke="#78350F"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'AtCoder':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="5.5" r="1.5" fill="#38BDF8" />
          <circle cx="9.2" cy="10" r="1.5" fill="#F59E0B" />
          <circle cx="14.8" cy="10" r="1.5" fill="#F59E0B" />
          <circle cx="6.5" cy="14.5" r="1.5" fill="#38BDF8" />
          <circle cx="12" cy="14.5" r="1.5" fill="#F59E0B" />
          <circle cx="17.5" cy="14.5" r="1.5" fill="#38BDF8" />
          <circle cx="4" cy="19" r="1.5" fill="#38BDF8" />
          <circle cx="9.3" cy="19" r="1.5" fill="#38BDF8" />
          <circle cx="14.7" cy="19" r="1.5" fill="#38BDF8" />
          <circle cx="20" cy="19" r="1.5" fill="#38BDF8" />
        </svg>
      );
    case 'GeeksforGeeks':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M10.5 10.2C9.8 8.8 8.3 8 6.8 8C4.4 8 2.8 9.8 2.8 12C2.8 14.2 4.4 16 6.8 16C8.8 16 10.3 14.7 10.6 12.6H7.2"
            fill="none"
            stroke="#16A34A"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 10.2C14.2 8.8 15.7 8 17.2 8C19.6 8 21.2 9.8 21.2 12C21.2 14.2 19.6 16 17.2 16C15.2 16 13.7 14.7 13.4 12.6H16.8"
            fill="none"
            stroke="#16A34A"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'HackerRank':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <polygon
            points="12,2.2 20.5,7.1 20.5,16.9 12,21.8 3.5,16.9 3.5,7.1"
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
          <rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="#0A66C2" />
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
