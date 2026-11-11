"use client";

import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { formatCurrency, formatNumberIndian } from "@/lib/utils/currency";

interface MonthlyTrendItem {
  month: number;
  monthName: string;
  savings: number;
}

interface SavingsTrendLineChartProps {
  data: MonthlyTrendItem[];
}

export function SavingsTrendLineChart({ data }: SavingsTrendLineChartProps) {
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const val = payload[0].value;
      return (
        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md text-xs">
          <p className="font-semibold text-slate-500">{label}</p>
          <p
            className={`font-mono font-bold mt-1 ${
              val >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
            }`}
          >
            Net Savings: {formatCurrency(val)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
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
          <ReferenceLine y={0} stroke="#94A3B8" strokeDasharray="3 3" />
          <Line
            type="monotone"
            dataKey="savings"
            stroke="#14284B"
            strokeWidth={2.5}
            dot={{ r: 4, fill: "#14284B" }}
            activeDot={{ r: 6, fill: "#9CC3E6" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
