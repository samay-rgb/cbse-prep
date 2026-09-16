"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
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
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { registerTestSync } from "@/lib/test-sync";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/lib/theme";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/subjects", label: "Subjects", icon: BookOpen },
  { href: "/questions", label: "Question Bank", icon: FileQuestion },
  { href: "/tests/create", label: "Create Test", icon: ListChecks },
  { href: "/tests", label: "My Tests", icon: History },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => registerTestSync(), []);

  async function handleLogout() {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-6 dark:border-slate-800">
          <BookOpenCheck className="h-7 w-7 text-indigo-600" />
          <span className="text-lg font-bold text-slate-900 dark:text-slate-100">CBSE Prep</span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/subjects" &&
                item.href !== "/tests" &&
                pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                )}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <div className="mb-2 rounded-lg bg-indigo-50 p-3 dark:bg-indigo-500/10">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              <Sparkles className="h-4 w-4" />
              AI Question Generator
            </div>
            <p className="mt-1 text-xs text-indigo-600 dark:text-indigo-400">
              Coming soon — generate new practice questions on demand.
            </p>
          </div>
          <div className="flex items-center justify-between">
            <button
              onClick={handleLogout}
              className="flex flex-1 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/10 dark:hover:text-red-400"
            >
              <LogOut className="h-5 w-5" />
              Logout
            </button>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <main className="ml-64 flex-1 px-8 py-8">{children}</main>
    </div>
  );
}