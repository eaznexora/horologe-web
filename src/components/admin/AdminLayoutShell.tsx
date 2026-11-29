"use client";

import React from "react";
import { usePathname } from "next/navigation";
import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";

export default function AdminLayoutShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/admin/login";

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <>
      {/* 1. FIXED SIDEBAR */}
      <AdminSidebar />

      {/* 2. SCROLLABLE MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto relative z-10">
        {/* Top Navbar */}
        <AdminHeader />

        {/* Main Dashboard Workspace */}
        <main className="flex-1 min-w-0 p-5 sm:p-6 lg:p-8">
          <div className="max-w-[1400px] mx-auto">{children}</div>
        </main>
      </div>
    </>
  );
}

