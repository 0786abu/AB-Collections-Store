'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';
import { useDialog } from '../ui/Modal';
import { cx } from '../lib/utils';
import { useAppSelector } from '@/redux/hooks';
export default function AdminShell({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const pathname = usePathname();
  const authenticated = useAppSelector((state) => state.auth.authenticated);
  useDialog(menu, ref, () => setMenu(false));
  useEffect(() => {
    setMounted(true);
    try {
      setCollapsed(localStorage.getItem('ab_admin_sidebar_collapsed') === 'true');
    } catch {}
  }, []);
  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    const media = window.matchMedia('(min-width:1024px)');
    const update = () => {
      if (media.matches) setMenu(false);
    };
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const collapse = () => {
    const value = !collapsed;
    setCollapsed(value);
    try {
      localStorage.setItem('ab_admin_sidebar_collapsed', String(value));
    } catch {}
  };
  if (!mounted || !authenticated)
    return <div className="py-20 text-center">Verifying your account…</div>;
  return (
    <div className="min-h-screen w-full min-w-0 print:hidden bg-gradient-to-br from-white via-white to-[#faf8f4] text-[#30332d]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-[180] focus:rounded-xl focus:bg-white focus:p-3"
      >
        Skip to admin content
      </a>
      <m.aside
        initial={false}
        animate={{ width: collapsed ? 88 : 256 }}
        transition={{
          type: 'spring',
          stiffness: 310,
          damping: 32,
          mass: 0.7,
          duration: reduced ? 0 : undefined,
        }}
        className="fixed bottom-4 left-4 top-4 z-40 hidden lg:block"
      >
        <AdminSidebar collapsed={collapsed} onCollapse={collapse} />
      </m.aside>
      <div
        className={cx(
          'min-w-0 px-4 pb-8 pt-4 transition-[padding] duration-300 motion-reduce:transition-none sm:px-6',
          collapsed ? 'lg:pl-[130px] lg:pr-6' : 'lg:pl-[300px] lg:pr-6',
        )}
      >
        <div className="mx-auto max-w-[1700px]">
          <AdminTopbar onMenu={() => setMenu(true)} />
          <main id="main" tabIndex={-1} className="min-w-0 p-0! outline-none">
            {children}
          </main>
        </div>
      </div>
      <AnimatePresence>
        {menu && (
          <m.div
            className="fixed inset-0 z-[150] bg-[#24241d]/25 backdrop-blur-[3px] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMenu(false)}
          >
            <m.div
              ref={ref}
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation"
              onClick={(e) => e.stopPropagation()}
              initial={{ x: reduced ? 0 : '-110%' }}
              animate={{ x: 0 }}
              exit={{ x: reduced ? 0 : '-110%' }}
              transition={{
                type: 'spring',
                stiffness: 330,
                damping: 34,
                duration: reduced ? 0 : undefined,
              }}
              className="absolute bottom-3 left-3 top-3 w-[min(280px,calc(100vw-24px))]"
            >
              <AdminSidebar mobile onNavigate={() => setMenu(false)} />
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
