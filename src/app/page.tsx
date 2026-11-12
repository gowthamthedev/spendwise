import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import {
  ArrowRight,
  PieChart,
  ShieldCheck,
  TrendingUp,
  BellRing,
  Wallet,
  Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Navigation */}
      <header className="h-16 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-20 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-[#14284B] flex items-center justify-center text-white font-bold text-lg shadow-sm">
            ₹
          </div>
          <div>
            <span className="font-bold tracking-tight text-[#14284B] dark:text-[#9CC3E6] text-lg">
              SpendWise
            </span>
            <span className="block text-[10px] uppercase font-semibold text-slate-400 -mt-1 tracking-wider">
              Personal Expense Suite
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 rounded-lg bg-[#14284B] hover:bg-[#1A3959] text-white text-xs font-semibold shadow-sm transition"
          >
            Create Free Account
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-20 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EAF2FA] dark:bg-slate-800/80 border border-[#9CC3E6]/40 text-[#14284B] dark:text-[#9CC3E6] text-xs font-medium mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Smart Personal Finance & Budgeting Platform</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 max-w-3xl leading-tight sm:leading-tight">
          Master Your Money with{" "}
          <span className="text-[#14284B] dark:text-[#9CC3E6]">Clarity, Control,</span>{" "}
          and Confidence.
        </h1>

        <p className="mt-5 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
          SpendWise helps you track every rupee, enforce strict monthly budgets,
          receive automatic threshold alerts before overspending, and visualize your financial
          health with comprehensive monthly and yearly reports.
        </p>

        {/* Primary Call-to-Actions */}
        <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          <Link
            href="/register"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#14284B] hover:bg-[#1A3959] text-white text-sm font-semibold shadow-md transition flex items-center justify-center gap-2"
          >
            <span>Create Your Account</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/login"
            className="w-full sm:w-auto px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            Sign In to Dashboard
          </Link>
        </div>

        {/* Core Value Pillars Grid */}
        <div className="mt-16 sm:mt-24 grid grid-cols-1 md:grid-cols-3 gap-6 text-left w-full">
          {/* Card 1 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-[#14284B] dark:text-[#9CC3E6] mb-4">
                <PieChart className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Category Budgets & Pace
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Set monthly limits per expense category and an overall budget target. A real-time pace calculator tells you your safe daily spending allowance.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] font-medium text-[#14284B] dark:text-[#9CC3E6]">
              • Color-coded progress bars & 1-click monthly copy
            </div>
          </div>

          {/* Card 2 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 mb-4">
                <BellRing className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Automatic Threshold Alerts
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                SpendWise continuously analyzes your outflows. When a budget reaches 80%, an approaching alert triggers; at 100%, an exceeded alert is dispatched.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] font-medium text-amber-600 dark:text-amber-400">
              • In-app bell counter with DB deduplication
            </div>
          </div>

          {/* Card 3 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 mb-4">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Visual Financial Reports
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Explore interactive donut category breakdowns, daily spending bars, yearly income vs. expense graphs, and generate printable statements.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              • Clean Indian Rupee (₹) formatting & CSV export
            </div>
          </div>
        </div>

        {/* Ready to start banner */}
        <div className="mt-12 sm:mt-16 w-full p-6 sm:p-8 rounded-2xl bg-[#14284B] text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md text-left">
          <div>
            <h2 className="text-lg sm:text-xl font-bold">
              Ready to take control of your spending?
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Create your account in under 30 seconds. Comes pre-loaded with standard categories.
            </p>
          </div>
          <Link
            href="/register"
            className="px-5 py-2.5 rounded-lg bg-white hover:bg-slate-100 text-[#14284B] text-xs font-bold transition shrink-0 shadow-sm"
          >
            Create Your Account
          </Link>
        </div>

        {/* Viva / Evaluation Demo Notice */}
        <div className="mt-8 text-xs text-slate-500 dark:text-slate-400">
          Evaluating for Project Review or Viva Defense?{" "}
          <Link
            href="/login?demo=1"
            className="font-semibold text-[#14284B] dark:text-[#9CC3E6] hover:underline"
          >
            Try the Pre-Loaded Demo Account (demo@spendwise.app) →
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
        <p>SpendWise – Personal Expense Management System • Built with Next.js & MySQL</p>
      </footer>
    </div>
  );
}
