import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Social Gaming Platform — Super Admin & Agency Console',
  description: 'Manage users, 20+ seat voice rooms, 6 multiplayer games, gifts, agencies, and reports.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">{children}</body>
    </html>
  );
}
