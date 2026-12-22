"use client";

import type { ReactNode } from "react";
import {
  MobileAppHeader,
  MobileAppHeaderProvider,
} from "@/components/ui/mobile-app-header";
import { Sidebar } from "@/components/sidebar";
import type { UserRole } from "@/lib/auth/types";
import {
  SAFE_AREA_TOP_CLASS,
  SAFE_AREA_X_CLASS,
} from "@/lib/viewport/safe-area";

export function AppShell({
  role,
  fullName,
  email,
  children,
}: {
  role: UserRole;
  fullName: string | null;
  email: string | undefined;
  children: ReactNode;
}) {
  return (
    <MobileAppHeaderProvider>
      <div className="forge-canvas fixed inset-0 flex min-h-0 bg-surface text-surface-foreground">
        <Sidebar role={role} fullName={fullName} email={email} />
        <div
          className={`flex min-h-0 flex-1 flex-col overflow-x-visible overflow-y-hidden ${SAFE_AREA_TOP_CLASS} ${SAFE_AREA_X_CLASS}`}
        >
          <MobileAppHeader />
          {children}
        </div>
      </div>
    </MobileAppHeaderProvider>
  );
}
