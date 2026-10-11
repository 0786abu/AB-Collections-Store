import type { Metadata } from 'next';
import '@fontsource-variable/manrope';
import './globals.css';
import StoreProvider from '@/components/providers/StoreProvider';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import CartDrawer from '@/components/layout/CartDrawer';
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
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[150] focus:bg-white focus:p-3"
          >
            Skip to content
          </a>
          <Navbar />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <Footer />
          <CartDrawer />
        </StoreProvider>
      </body>
    </html>
  );
}
