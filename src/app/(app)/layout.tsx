"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  BookOpen,
  FileQuestion,
  ListChecks,
  BarChart3,
  History,
  LogOut,
  BookOpenCheck,
  Sparkles,
  UserRound,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { registerTestSync } from "@/lib/test-sync";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/lib/theme";

const COLLAPSE_KEY = "cbse_sidebar_collapsed";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/subjects", label: "Subjects", icon: BookOpen },
  { href: "/questions", label: "Question Bank", icon: FileQuestion },
  { href: "/tests/create", label: "Create Test", icon: ListChecks },
  { href: "/tests", label: "My Tests", icon: History },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COLLAPSE_KEY);
      // Hydration-safe: read persisted preference after mount only.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved != null) setCollapsed(saved === "1");
    } catch {
      // ignore storage errors
    }
    registerTestSync();
  }, []);

  useEffect(() => {
    // Close the mobile drawer after navigating to a new route.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  function isActive(item: (typeof navItems)[number]) {
    return (
      pathname === item.href ||
      (item.href !== "/subjects" &&
        item.href !== "/tests" &&
        pathname.startsWith(item.href))
    );
  }

  async function handleLogout() {
    setMobileOpen(false);
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar: off-canvas on mobile, collapsible on desktop */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-all duration-200 dark:border-slate-800 dark:bg-slate-900",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          collapsed ? "lg:w-20" : "lg:w-64"
        )}
        aria-label="Sidebar"
      >
        <div className="flex h-16 shrink-0 items-center gap-2 border-b border-slate-200 px-5 dark:border-slate-800 lg:px-4">
          <Link
            href="/dashboard"
            className={cn(
              "flex min-w-0 flex-1 items-center gap-2",
              collapsed && "lg:hidden"
            )}
            onClick={() => setMobileOpen(false)}
          >
            <BookOpenCheck className="h-7 w-7 shrink-0 text-indigo-600" />
            <span
              className={cn(
                "truncate text-lg font-bold text-slate-900 dark:text-slate-100",
                collapsed && "lg:hidden"
              )}
            >
              CBSE Prep
            </span>
          </Link>

          {/* Close (mobile) */}
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Collapse toggle (desktop) */}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden shrink-0 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:block"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-5 w-5" />
            ) : (
              <PanelLeftClose className="h-5 w-5" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3 lg:p-2">
          {navItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100",
                  collapsed && "lg:justify-center lg:px-2"
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                <span className={cn(collapsed && "lg:hidden")}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">
          <div
            className={cn(
              "mb-2 flex flex-col gap-2 rounded-lg bg-indigo-50 p-3 dark:bg-indigo-500/10",
              collapsed && "lg:items-center lg:p-2"
            )}
          >
            <span
              className={cn(
                "flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300",
                collapsed && "lg:hidden"
              )}
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              AI Question Generator
            </span>
            <p
              className={cn(
                "text-xs leading-relaxed text-indigo-600 dark:text-indigo-400",
                collapsed && "lg:hidden"
              )}
            >
              Coming soon — generate new practice questions on demand.
            </p>
            {collapsed && <Sparkles className="hidden h-5 w-5 text-indigo-600 dark:text-indigo-400 lg:block" />}
          </div>

          <div
            className={cn(
              "flex items-center justify-between",
              collapsed && "lg:flex-col lg:gap-2"
            )}
          >
            <button
              onClick={handleLogout}
              className={cn(
                "flex flex-1 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/10 dark:hover:text-red-400",
                collapsed && "lg:flex-none lg:justify-center lg:px-2"
              )}
            >
              <LogOut className="h-5 w-5 shrink-0" />
              <span className={cn(collapsed && "lg:hidden")}>Logout</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 lg:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/dashboard" className="flex items-center gap-2">
          <BookOpenCheck className="h-6 w-6 text-indigo-600" />
          <span className="text-base font-bold text-slate-900 dark:text-slate-100">
            CBSE Prep
          </span>
        </Link>
        <ThemeToggle className="ml-auto" />
      </header>

      {/* Main content */}
      <main
        className={cn(
          "px-4 pb-10 pt-6 md:px-8",
          collapsed ? "lg:pl-24" : "lg:pl-72"
        )}
      >
        {children}
      </main>
    </div>
  );
}