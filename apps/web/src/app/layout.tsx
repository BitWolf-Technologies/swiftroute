import { Providers } from '@/components/providers';
import '@fontsource-variable/inter';
import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'SwiftRoute · Delivery operations',
  description:
    'A complete delivery management and simulated live tracking experience. Demo Project — Developed by BIT-WOLF.',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
