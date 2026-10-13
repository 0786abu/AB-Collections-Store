"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { LazyMotion, domAnimation, MotionConfig } from "framer-motion";
import toast from "react-hot-toast";
import { makeAdminStore, type AdminStore } from "@/redux/admin/store";
import { hydrateAdmin, setAdminReady } from "@/redux/admin/slices/adminSlice";
import { isAdminSnapshot } from "@/redux/admin/persistence";
const KEY = "ab_collections_admin_v1";
export default function AdminProvider({ children }: { children: ReactNode }) {
  const storeRef = useRef<AdminStore | null>(null);
  const [ready, setReady] = useState(false);
  if (!storeRef.current) storeRef.current = makeAdminStore();
  useEffect(() => {
    const store = storeRef.current!;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let storageError = false;
    try {
      const cached = localStorage.getItem(KEY);
      if (cached) {
        const saved: unknown = JSON.parse(cached);
        if (isAdminSnapshot(saved)) store.dispatch(hydrateAdmin(saved.data));
      }
    } catch {
      /* A damaged demo snapshot is ignored; seed data remains available. */
    }
    store.dispatch(setAdminReady());
    setReady(true);
    const persist = () => {
      try {
        const {
          pending: _pending,
          error: _error,
          ...data
        } = store.getState().admin;
        localStorage.setItem(KEY, JSON.stringify({ version: 1, data }));
      } catch {
        if (!storageError) {
          toast(
            "Changes are saved for this session. Browser storage is full.",
            { icon: "ℹ️" },
          );
          storageError = true;
        }
      }
    };
    const unsubscribe = store.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(persist, 250);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
      persist();
    };
  }, []);
  return (
    <Provider store={storeRef.current}>
      <MotionConfig reducedMotion="user">
        <LazyMotion features={domAnimation} strict>
          {ready ? (
            children
          ) : (
            <div className="grid min-h-screen place-items-center bg-[#fffdfa] text-center">
              <div>
                <span className="block font-serif text-5xl text-[#a87a31]">
                  AB
                </span>
                <p className="mt-4 text-xs text-[#9c8b70]">
                  Opening your admin workspace…
                </p>
              </div>
            </div>
          )}
        </LazyMotion>
      </MotionConfig>
    </Provider>
  );
}
