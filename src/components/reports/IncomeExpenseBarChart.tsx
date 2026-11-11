"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import { formatCurrency, formatNumberIndian } from "@/lib/utils/currency";

interface MonthlyTrendItem {
  month: number;
  monthName: string;
  income: number;
  expense: number;
  savings: number;
}

interface IncomeExpenseBarChartProps {
  data: MonthlyTrendItem[];
}

export function IncomeExpenseBarChart({ data }: IncomeExpenseBarChartProps) {
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md text-xs space-y-1">
          <p className="font-semibold text-slate-800 dark:text-slate-100">{label}</p>
          <div className="flex items-center justify-between gap-4">
            <span className="text-emerald-600 font-medium">Income:</span>
            <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
              {formatCurrency(payload[0]?.value ?? 0)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-rose-600 font-medium">Expenses:</span>
            <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
              {formatCurrency(payload[1]?.value ?? 0)}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
          <XAxis
            dataKey="monthName"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#64748B" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickFormatter={(val) => `₹${formatNumberIndian(val)}`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="top"
            height={36}
            iconType="circle"
            formatter={(value: string) => (
              <span className="text-xs font-semibold capitalize text-slate-700 dark:text-slate-300">
                {value}
              </span>
            )}
          />
          <Bar name="Income" dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} />
          <Bar name="Expenses" dataKey="expense" fill="#14284B" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
