import React from "react";
import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-slate-50 dark:bg-slate-950 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center text-center">
          <Link href="/" className="inline-flex items-center gap-2 group">
            <div className="h-11 w-11 rounded-xl bg-[#14284B] flex items-center justify-center text-white font-bold text-2xl shadow-md transition-transform group-hover:scale-105">
              ₹
            </div>
            <span className="text-2xl font-bold tracking-tight text-[#14284B] dark:text-[#9CC3E6]">
              SpendWise
            </span>
          </Link>
          <p className="mt-2 text-xs font-medium tracking-wide uppercase text-slate-500 dark:text-slate-400">
            Personal Expense Management System
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 py-8 px-6 sm:px-10 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          {children}
        </div>

        <p className="text-center text-xs text-slate-400 dark:text-slate-600">
          SpendWise • BCA Final Year Project
        </p>
      </div>
    </div>
  );
}
