import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'RMS-BMC Waiter Tablet',
  description:
    'Waiter tablet POS workspace connected to the RMS-BMC Restaurant Management System.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'RMS Waiter',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F4F4F2] text-zinc-950 antialiased selection:bg-emerald-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
