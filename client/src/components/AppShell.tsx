"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Footer } from "./store/Footer";
import { Header } from "./store/Header";
import { MobileBottomNav } from "./MobileBottomNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFullWidthPage = pathname === "/lessons" || pathname?.startsWith("/blogs");
  const isAdminPage = pathname?.startsWith("/admin");

  if (isAdminPage) {
    return (
      <div className="min-h-screen bg-background font-body text-on-surface antialiased">
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background font-body text-on-surface selection:bg-primary-fixed selection:text-on-primary-fixed">
      <Suspense fallback={<div className="h-[72px] bg-background border-b border-outline-variant" />}>
        <Header />
      </Suspense>
      <main
        className={
          isFullWidthPage
            ? "flex-1 pt-[72px] pb-20 md:pb-0"
            : "mx-auto w-full max-w-7xl flex-1 px-4 pt-24 pb-24 md:pb-12 sm:px-6 lg:px-8"
        }
      >
        {children}
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
