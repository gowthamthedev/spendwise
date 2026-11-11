"use server";

import { prisma } from "@/lib/db/prisma";
import { loginSchema, registerSchema, LoginInput, RegisterInput } from "@/lib/validations/auth.schema";
import { hashPassword, verifyPassword } from "@/lib/auth/passwords";
import { createSessionCookie, deleteSessionCookie } from "@/lib/auth/session";
import { rateLimiter } from "@/lib/services/rate-limiter";
import { seedDefaultCategoriesForUser } from "@/lib/services/category-defaults";
import { redirect } from "next/navigation";

export interface AuthActionResult {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export async function loginAction(input: LoginInput): Promise<AuthActionResult> {
  const validation = loginSchema.safeParse(input);
  if (!validation.success) {
    const fieldErrors: Record<string, string> = {};
    validation.error.errors.forEach((err) => {
      const field = err.path[0] as string;
      fieldErrors[field] = err.message;
    });
    return { success: false, error: "Validation failed", fieldErrors };
  }

  const { email, password } = validation.data;

  // Rate Limiting Check
  const rateLimitStatus = rateLimiter.check(email);
  if (rateLimitStatus.isLimited) {
    return {
      success: false,
      error: `Too many failed login attempts. Please wait ${Math.ceil(
        rateLimitStatus.retryAfterSeconds / 60
      )} minute(s) before trying again.`,
    };
  }

  // Lookup User
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    const failureStatus = rateLimiter.recordFailure(email);
    if (failureStatus.isLimited) {
      return {
        success: false,
        error: "Too many failed login attempts. Account temporarily locked for 15 minutes.",
      };
    }
    return { success: false, error: "Invalid email or password" };
  }

  // Verify Password
  const isPasswordValid = await verifyPassword(password, user.passwordHash);
  if (!isPasswordValid) {
    const failureStatus = rateLimiter.recordFailure(email);
    if (failureStatus.isLimited) {
      return {
        success: false,
        error: "Too many failed login attempts. Account temporarily locked for 15 minutes.",
      };
    }
    return { success: false, error: "Invalid email or password" };
  }

  // Success: Clear Rate Limit and Create Session
  rateLimiter.recordSuccess(email);
  await createSessionCookie(user.id);

  return { success: true };
}

export async function registerAction(input: RegisterInput): Promise<AuthActionResult> {
  const validation = registerSchema.safeParse(input);
  if (!validation.success) {
    const fieldErrors: Record<string, string> = {};
    validation.error.errors.forEach((err) => {
      const field = err.path[0] as string;
      fieldErrors[field] = err.message;
    });
    return { success: false, error: "Validation failed", fieldErrors };
  }

  const { name, email, password } = validation.data;

  // Check existing user
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    return {
      success: false,
      fieldErrors: {
        email: "An account with this email address already exists.",
      },
      error: "An account with this email already exists.",
    };
  }

  // Hash Password
  const passwordHash = await hashPassword(password);

  // Create User & Seed Default Categories
  const newUser = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
    });

    await seedDefaultCategoriesForUser(createdUser.id, tx as any);
    return createdUser;
  });

  // Create Session Cookie
  await createSessionCookie(newUser.id);

  return { success: true };
}

export async function logoutAction(): Promise<void> {
  await deleteSessionCookie();
  redirect("/login");
}
