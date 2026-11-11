"use server";

import { prisma } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";

export async function getNotificationsAction(filter: "ALL" | "UNREAD" = "ALL") {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  const where: any = { userId: user.id };
  if (filter === "UNREAD") {
    where.isRead = false;
  }

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      include: {
        budget: {
          include: {
            category: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.notification.count({
      where: {
        userId: user.id,
        isRead: false,
      },
    }),
  ]);

  return { notifications, unreadCount };
}

export async function markNotificationAsReadAction(id: string) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  await prisma.notification.updateMany({
    where: {
      id,
      userId: user.id,
    },
    data: {
      isRead: true,
    },
  });

  revalidatePath("/notifications");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function markAllNotificationsAsReadAction() {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  await prisma.notification.updateMany({
    where: {
      userId: user.id,
      isRead: false,
    },
    data: {
      isRead: true,
    },
  });

  revalidatePath("/notifications");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteNotificationAction(id: string) {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");

  await prisma.notification.deleteMany({
    where: {
      id,
      userId: user.id,
    },
  });

  revalidatePath("/notifications");
  revalidatePath("/dashboard");
  return { success: true };
}
