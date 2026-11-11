"use server";

import { getSessionUser } from "@/lib/auth/session";
import { getMonthlyReportData, getYearlyReportData } from "@/lib/services/report-service";

export async function getMonthlyReportAction(month: number, year: number) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  return getMonthlyReportData(user.id, month, year);
}

export async function getYearlyReportAction(year: number) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  return getYearlyReportData(user.id, year);
}
