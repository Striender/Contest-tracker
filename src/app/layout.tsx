import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/ThemeProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'CodePulse · CP & DSA Contest & Profile Tracker',
  description:
    'All-in-one competitive programming contest calendar, profile portfolio analytics, and calendar connector across Codeforces, LeetCode, CodeChef, AtCoder, GeeksforGeeks, and HackerRank.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full font-sans">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
