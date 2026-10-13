import type { Metadata } from 'next';
import '@fontsource-variable/manrope';
import './globals.css';
import StoreProvider from '@/components/providers/StoreProvider';
import StorefrontBoundary from '@/components/admin/shell/StorefrontBoundary';
export const metadata: Metadata = {
  title: { default: 'AB Collections — Everyday essentials', template: '%s | AB Collections' },
  description:
    'Thoughtfully chosen mobile accessories. Discover chargers, cables, power banks and build your own bundle.',
  icons: { icon: '/favicon.svg' },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <StorefrontBoundary>{children}</StorefrontBoundary>
        </StoreProvider>
      </body>
    </html>
  );
}
