import type { Metadata } from "next";
import AdminProvider from "@/components/admin/shell/AdminProvider";
import AdminShell from "@/components/admin/shell/AdminShell";
export const metadata: Metadata = {
  title: {
    default: "Admin overview | AB Collections",
    template: "%s | AB Collections Admin",
  },
  robots: { index: false, follow: false },
};
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminProvider>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  );
}
