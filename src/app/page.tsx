import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { formatCurrency } from "@/lib/utils/currency";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Check database connectivity
  let dbStatus = "Connecting...";
  let userCount = 0;
  let transactionCount = 0;

  try {
    userCount = await prisma.user.count();
    transactionCount = await prisma.transaction.count();
    dbStatus = "Connected (MySQL)";
  } catch (err: unknown) {
    dbStatus = `Connection Error: ${err instanceof Error ? err.message : String(err)}`;
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-6 text-slate-900 dark:text-slate-100">
      <div className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
        <div className="flex items-center space-x-3 mb-6">
          <div className="h-10 w-10 rounded-lg bg-[#14284B] flex items-center justify-center text-white font-bold text-xl shadow">
            ₹
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#14284B] dark:text-[#9CC3E6]">
              SpendWise
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Personal Expense Management System (BCA Final-Year Project)
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-4 border border-slate-100 dark:border-slate-800 space-y-2 mb-6">
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Database Engine:</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {dbStatus}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Seeded Demo Users:</span>
            <span className="font-medium">{userCount}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Seeded Transactions:</span>
            <span className="font-medium">{transactionCount}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Sample Currency Format:</span>
            <span className="font-mono font-medium text-[#14284B] dark:text-[#9CC3E6]">
              {formatCurrency(75000)}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/login"
            className="flex-1 text-center py-2.5 px-4 rounded-lg bg-[#14284B] hover:bg-[#1A3959] text-white font-medium text-sm transition shadow-sm"
          >
            Go to Login
          </Link>
          <Link
            href="/register"
            className="flex-1 text-center py-2.5 px-4 rounded-lg bg-[#EAF2FA] hover:bg-[#DCE5F2] text-[#14284B] font-medium text-sm transition border border-[#9CC3E6]/30"
          >
            Create Account
          </Link>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
          <p className="text-xs text-slate-400">
            Demo Credentials: <span className="font-mono font-medium text-slate-600 dark:text-slate-300">demo@spendwise.app</span> / <span className="font-mono font-medium text-slate-600 dark:text-slate-300">Password@123</span>
          </p>
        </div>
      </div>
    </main>
  );
}
