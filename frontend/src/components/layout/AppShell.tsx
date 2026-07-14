"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MobileNav } from "@/components/layout/MobileNav";
import { useAuth } from "@/providers/AuthProvider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Synchronize sidebar state from localStorage if available
  useEffect(() => {
    const saved = localStorage.getItem("sidebar-collapsed");
    if (saved) {
      setIsSidebarCollapsed(saved === "true");
    }
  }, []);

  const handleCollapse = (collapsed: boolean) => {
    setIsSidebarCollapsed(collapsed);
    localStorage.setItem("sidebar-collapsed", String(collapsed));
  };

  // Route protection redirect checks
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token && pathname !== "/login") {
      window.location.href = "/login";
    }
  }, [pathname, user]);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  // Show a premium loading screen while checking auth
  if (loading || (!user && typeof window !== "undefined" && localStorage.getItem("accessToken"))) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0B0F19] text-white">
        <Loader2 className="w-10 h-10 text-accent animate-spin mb-4" />
        <p className="text-xs uppercase tracking-widest text-muted-foreground animate-pulse">
          Authenticating Session...
        </p>
      </div>
    );
  }

  // Render nothing if unauthorized (useEffect redirects)
  if (!user && typeof window !== "undefined" && !localStorage.getItem("accessToken")) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      {/* Sidebar for Desktop */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={handleCollapse}
      />

      {/* Slide-over Drawer for Mobile */}
      <MobileNav
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Pane */}
      <div
        className={`flex flex-col min-h-screen transition-all duration-300 ${
          isSidebarCollapsed ? "md:pl-16" : "md:pl-64"
        }`}
      >
        {/* Topbar Header */}
        <TopBar onMenuToggle={() => setIsMobileMenuOpen(true)} />

        {/* Content Workspace */}
        <main className="flex-grow p-4 md:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
