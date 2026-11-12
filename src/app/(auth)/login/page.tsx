"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { loginAction } from "@/lib/actions/auth.actions";
import { AlertCircle, ArrowRight, Loader2, KeyRound, UserPlus } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (searchParams.get("demo") === "1") {
      setEmail("demo@spendwise.app");
      setPassword("Password@123");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      const res = await loginAction({ email, password });
      if (res.success) {
        router.push(callbackUrl);
        router.refresh();
      } else {
        setErrorMessage(res.error || "Login failed");
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
      }
    } catch {
      setErrorMessage("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillDemo = () => {
    setEmail("demo@spendwise.app");
    setPassword("Password@123");
    setErrorMessage(null);
    setFieldErrors({});
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Sign In to SpendWise
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Access your personal expenses, budgets, and financial reports.
        </p>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-2.5 text-red-700 dark:text-red-300 text-xs">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1"
          >
            Email Address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm transition focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950 ${
              fieldErrors.email
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-300 dark:border-slate-700"
            }`}
          />
          {fieldErrors.email && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm transition focus:outline-none focus:ring-2 focus:ring-[#14284B] dark:focus:ring-[#9CC3E6] bg-white dark:bg-slate-950 ${
              fieldErrors.password
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-300 dark:border-slate-700"
            }`}
          />
          {fieldErrors.password && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2.5 px-4 rounded-lg bg-[#14284B] hover:bg-[#1A3959] text-white font-medium text-sm transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Signing In...
            </>
          ) : (
            <>
              Sign In
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Prominent New User Onboarding Callout */}
      <div className="p-3.5 rounded-xl bg-[#EAF2FA]/80 dark:bg-slate-800/60 border border-[#9CC3E6]/40 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <UserPlus className="w-4 h-4 text-[#14284B] dark:text-[#9CC3E6] shrink-0" />
          <span>New to SpendWise?</span>
        </div>
        <Link
          href="/register"
          className="font-bold text-[#14284B] dark:text-[#9CC3E6] hover:underline"
        >
          Create an Account →
        </Link>
      </div>

      {/* Demo Credentials Quick-Fill (Discreet for viva evaluators) */}
      <div className="pt-1 text-center">
        <button
          type="button"
          onClick={handleFillDemo}
          className="text-[11px] text-slate-400 dark:text-slate-500 hover:text-[#14284B] dark:hover:text-[#9CC3E6] transition underline inline-flex items-center gap-1"
        >
          <KeyRound className="w-3 h-3" />
          Use Viva Demo Account (demo@spendwise.app)
        </button>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
