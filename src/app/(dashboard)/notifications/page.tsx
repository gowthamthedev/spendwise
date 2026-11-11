"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  getNotificationsAction,
  markNotificationAsReadAction,
  markAllNotificationsAsReadAction,
  deleteNotificationAction,
} from "@/lib/actions/notification.actions";
import {
  Bell,
  CheckCheck,
  AlertTriangle,
  AlertOctagon,
  Trash2,
  Check,
  Loader2,
} from "lucide-react";
import { formatDateIndian } from "@/lib/utils/dates";

interface NotificationItem {
  id: string;
  threshold: "APPROACHING_80" | "EXCEEDED_100";
  message: string;
  isRead: boolean;
  month: number;
  year: number;
  createdAt: Date | string;
  budget?: {
    category?: {
      name: string;
      color: string;
    } | null;
  } | null;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getNotificationsAction(filter);
      setNotifications(res.notifications as unknown as NotificationItem[]);
      setUnreadCount(res.unreadCount);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationAsReadAction(id);
      await fetchNotifications();
    } catch (err) {
      console.error("Error marking notification read:", err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsReadAction();
      await fetchNotifications();
    } catch (err) {
      console.error("Error marking all read:", err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNotificationAction(id);
      await fetchNotifications();
    } catch (err) {
      console.error("Error deleting notification:", err);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14284B] dark:text-[#9CC3E6]">
            Notifications
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Automated threshold alerts when spending nears or exceeds budget limits.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs transition"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            Mark All as Read ({unreadCount})
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setFilter("ALL")}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
            filter === "ALL"
              ? "bg-[#14284B] text-white dark:bg-[#9CC3E6] dark:text-[#14284B]"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          All Notifications
        </button>
        <button
          onClick={() => setFilter("UNREAD")}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition flex items-center gap-1.5 ${
            filter === "UNREAD"
              ? "bg-[#14284B] text-white dark:bg-[#9CC3E6] dark:text-[#14284B]"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          Unread Only
          {unreadCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-red-500" />
          )}
        </button>
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No notifications
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            You are fully caught up! Threshold alerts will appear here when budgets are approached or exceeded.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => {
            const isExceeded = item.threshold === "EXCEEDED_100";
            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition flex items-start gap-3.5 ${
                  item.isRead
                    ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-80"
                    : "bg-slate-50 dark:bg-slate-850 border-[#14284B]/20 dark:border-[#9CC3E6]/30 shadow-xs"
                }`}
              >
                <div
                  className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                    isExceeded
                      ? "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
                      : "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400"
                  }`}
                >
                  {isExceeded ? (
                    <AlertOctagon className="w-5 h-5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        isExceeded
                          ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {isExceeded ? "Budget Exceeded (100%+)" : "Budget Approaching (80%+)"}
                    </span>
                    {!item.isRead && (
                      <span className="w-2 h-2 rounded-full bg-red-500" />
                    )}
                  </div>

                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200 mt-1.5 leading-relaxed">
                    {item.message}
                  </p>

                  <span className="block text-[11px] text-slate-400 mt-1">
                    {formatDateIndian(item.createdAt)}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!item.isRead && (
                    <button
                      onClick={() => handleMarkAsRead(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition"
                      title="Mark as read"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition"
                    title="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
