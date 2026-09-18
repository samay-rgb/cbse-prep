import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, BarChart3, LogIn, UserPlus, PlayCircle } from "lucide-react";
import { ThemeToggle } from "@/lib/theme";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "CBSE Class 12 Self-Assessment",
  description:
    "Practice chapter-wise CBSE Class 12 tests, attempt NCERT-aligned questions and track your progress with detailed analytics.",
  alternates: { canonical: "/" },
};

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: SITE_URL,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    description: SITE_DESCRIPTION,
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  };

  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <BookOpen className="h-8 w-8 text-indigo-600" />
            <span className="text-xl font-bold text-slate-900 dark:text-slate-100">CBSE Prep</span>
          </div>
          <nav className="flex items-center gap-4">
            <ThemeToggle />
            <Link
              href="/auth/login"
              className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <LogIn className="h-4 w-4" />
              Login
            </Link>
            <Link
              href="/auth/register"
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
            >
              <UserPlus className="h-4 w-4" />
              Sign Up
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 sm:text-6xl">
            CBSE Class 12
            <br />
            <span className="text-indigo-600">Self-Assessment Platform</span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-400">
            Practice chapter-wise tests, attempt previous year papers, and track
            your progress with detailed analytics — all aligned to the NCERT
            syllabus.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/auth/register"
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <UserPlus className="h-5 w-5" />
              Get Started Free
            </Link>
            <Link
              href="/tests/demo"
              className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-8 py-3 text-base font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <PlayCircle className="h-5 w-5" />
              Try a Sample Test
            </Link>
            <Link
              href="/auth/login"
              className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-8 py-3 text-base font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogIn className="h-5 w-5" />
              I already have an account
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <BookOpen className="h-8 w-8 text-indigo-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
                19 Subjects
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                All streams: Science, Commerce, Humanities, Languages & more
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <BarChart3 className="h-8 w-8 text-indigo-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
                Progress Tracking
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Identify weak areas with detailed analytics and history
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <BookOpen className="h-8 w-8 text-indigo-600" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
                CBSE Pattern
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Questions styled after previous year papers and NCERT textbooks
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}