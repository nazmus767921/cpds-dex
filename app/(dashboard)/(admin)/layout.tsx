import type { ReactNode } from "react";
import { Suspense } from "react";
import { AdminSubNav } from "@/components/admin/admin-sub-nav";

export default function AdminSectionLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="space-y-3">
      <Suspense fallback={null}>
        <AdminSubNav />
      </Suspense>
      {children}
    </div>
  );
}
