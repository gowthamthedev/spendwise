import { PrismaClient, CategoryType, TransactionType, NotificationThreshold } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting SpendWise Database Seed...");

  // 1. Clean existing demo data if present
  const existingUser = await prisma.user.findUnique({
    where: { email: "demo@spendwise.app" },
  });

  if (existingUser) {
    console.log("Cleaning up prior demo user data...");
    await prisma.user.delete({
      where: { id: existingUser.id },
    });
  }

  // 2. Create Primary Demo User
  // Password: Password@123
  const passwordHash = await bcrypt.hash("Password@123", 12);
  const demoUser = await prisma.user.create({
    data: {
      name: "Gowtham (Demo User)",
      email: "demo@spendwise.app",
      passwordHash,
    },
  });
  console.log(`✅ Demo user created: demo@spendwise.app / Password@123 [ID: ${demoUser.id}]`);

  // 3. Seed Default Categories
  const defaultCategoriesData = [
    // Income Categories
    { name: "Salary", type: CategoryType.INCOME, color: "#10B981", isDefault: true },
    { name: "Freelance", type: CategoryType.INCOME, color: "#06B6D4", isDefault: true },
    { name: "Investments", type: CategoryType.INCOME, color: "#6366F1", isDefault: true },
    { name: "Other Income", type: CategoryType.INCOME, color: "#8B5CF6", isDefault: true },
    // Expense Categories
    { name: "Food & Dining", type: CategoryType.EXPENSE, color: "#F97316", isDefault: true },
    { name: "Rent & Housing", type: CategoryType.EXPENSE, color: "#EF4444", isDefault: true },
    { name: "Utilities", type: CategoryType.EXPENSE, color: "#F59E0B", isDefault: true },
    { name: "Transport", type: CategoryType.EXPENSE, color: "#3B82F6", isDefault: true },
    { name: "Shopping", type: CategoryType.EXPENSE, color: "#EC4899", isDefault: true },
    { name: "Health & Fitness", type: CategoryType.EXPENSE, color: "#14B8A6", isDefault: true },
    { name: "Education", type: CategoryType.EXPENSE, color: "#84CC16", isDefault: true },
    { name: "Entertainment", type: CategoryType.EXPENSE, color: "#A855F7", isDefault: true },
    { name: "Other Expense", type: CategoryType.EXPENSE, color: "#64748B", isDefault: true },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of defaultCategoriesData) {
    const created = await prisma.category.create({
      data: {
        ...cat,
        userId: demoUser.id,
      },
    });
    categoryMap.set(cat.name, created.id);
  }
  console.log(`✅ Seeded ${defaultCategoriesData.length} default categories.`);

  // 4. Seed 3 Months of Transactions (Sep 2026, Oct 2026, Nov 2026)
  const transactionsData = [
    // --- September 2026 ---
    { amount: "75000.00", type: TransactionType.INCOME, cat: "Salary", date: "2026-09-01", note: "September Monthly Salary" },
    { amount: "15000.00", type: TransactionType.INCOME, cat: "Freelance", date: "2026-09-12", note: "Web Design Project" },
    { amount: "22000.00", type: TransactionType.EXPENSE, cat: "Rent & Housing", date: "2026-09-02", note: "Apartment Rent" },
    { amount: "3200.00", type: TransactionType.EXPENSE, cat: "Utilities", date: "2026-09-05", note: "Electricity & Water Bill" },
    { amount: "1299.00", type: TransactionType.EXPENSE, cat: "Utilities", date: "2026-09-06", note: "Fiber Broadband" },
    { amount: "4200.00", type: TransactionType.EXPENSE, cat: "Food & Dining", date: "2026-09-07", note: "Monthly Grocery Restock" },
    { amount: "1850.00", type: TransactionType.EXPENSE, cat: "Food & Dining", date: "2026-09-14", note: "Dinner with team" },
    { amount: "2100.00", type: TransactionType.EXPENSE, cat: "Transport", date: "2026-09-08", note: "Fuel refills" },
    { amount: "950.00", type: TransactionType.EXPENSE, cat: "Transport", date: "2026-09-20", note: "Metro smartcard recharge" },
    { amount: "4500.00", type: TransactionType.EXPENSE, cat: "Shopping", date: "2026-09-15", note: "Work apparel" },
    { amount: "1600.00", type: TransactionType.EXPENSE, cat: "Entertainment", date: "2026-09-19", note: "Movie tickets & snacks" },
    { amount: "1200.00", type: TransactionType.EXPENSE, cat: "Health & Fitness", date: "2026-09-25", note: "Gym supplement & vitamins" },

    // --- October 2026 ---
    { amount: "75000.00", type: TransactionType.INCOME, cat: "Salary", date: "2026-10-01", note: "October Monthly Salary" },
    { amount: "5200.00", type: TransactionType.INCOME, cat: "Investments", date: "2026-10-18", note: "Dividend payout" },
    { amount: "22000.00", type: TransactionType.EXPENSE, cat: "Rent & Housing", date: "2026-10-02", note: "Apartment Rent" },
    { amount: "3450.00", type: TransactionType.EXPENSE, cat: "Utilities", date: "2026-10-04", note: "Electricity bill" },
    { amount: "1299.00", type: TransactionType.EXPENSE, cat: "Utilities", date: "2026-10-05", note: "Fiber Broadband" },
    { amount: "4800.00", type: TransactionType.EXPENSE, cat: "Food & Dining", date: "2026-10-08", note: "Supermarket groceries" },
    { amount: "2400.00", type: TransactionType.EXPENSE, cat: "Food & Dining", date: "2026-10-15", note: "Weekend family dining" },
    { amount: "3100.00", type: TransactionType.EXPENSE, cat: "Food & Dining", date: "2026-10-24", note: "Diwali sweets & snacks" },
    { amount: "2500.00", type: TransactionType.EXPENSE, cat: "Transport", date: "2026-10-10", note: "Cab rides & tolls" },
    { amount: "1800.00", type: TransactionType.EXPENSE, cat: "Transport", date: "2026-10-22", note: "Vehicle servicing" },
    { amount: "8999.00", type: TransactionType.EXPENSE, cat: "Shopping", date: "2026-10-20", note: "Festive festival gifts" },
    { amount: "2800.00", type: TransactionType.EXPENSE, cat: "Entertainment", date: "2026-10-27", note: "Concert tickets" },
    { amount: "2500.00", type: TransactionType.EXPENSE, cat: "Education", date: "2026-10-12", note: "Cloud certification course" },

    // --- November 2026 (Current Month) ---
    { amount: "75000.00", type: TransactionType.INCOME, cat: "Salary", date: "2026-11-01", note: "November Monthly Salary" },
    { amount: "20000.00", type: TransactionType.INCOME, cat: "Freelance", date: "2026-11-07", note: "Client Consultation Fee" },
    { amount: "22000.00", type: TransactionType.EXPENSE, cat: "Rent & Housing", date: "2026-11-02", note: "Apartment Rent" },
    { amount: "3100.00", type: TransactionType.EXPENSE, cat: "Utilities", date: "2026-11-03", note: "Electricity bill" },
    { amount: "1299.00", type: TransactionType.EXPENSE, cat: "Utilities", date: "2026-11-04", note: "Broadband recharge" },
    { amount: "5200.00", type: TransactionType.EXPENSE, cat: "Food & Dining", date: "2026-11-05", note: "Organic groceries & staples" },
    { amount: "3100.00", type: TransactionType.EXPENSE, cat: "Food & Dining", date: "2026-11-09", note: "Weekend brunch & coffee" },
    { amount: "1900.00", type: TransactionType.EXPENSE, cat: "Food & Dining", date: "2026-11-10", note: "Midweek dinner" },
    { amount: "2200.00", type: TransactionType.EXPENSE, cat: "Transport", date: "2026-11-06", note: "Fuel refill" },
    { amount: "4200.00", type: TransactionType.EXPENSE, cat: "Shopping", date: "2026-11-08", note: "Winter jacket" },
    { amount: "1800.00", type: TransactionType.EXPENSE, cat: "Entertainment", date: "2026-11-09", note: "Weekend gaming subscription" },
  ];

  for (const t of transactionsData) {
    const categoryId = categoryMap.get(t.cat);
    if (!categoryId) continue;

    await prisma.transaction.create({
      data: {
        userId: demoUser.id,
        categoryId,
        type: t.type,
        amount: t.amount,
        date: new Date(t.date),
        note: t.note,
      },
    });
  }
  console.log(`✅ Seeded ${transactionsData.length} transactions across 3 months.`);

  // 5. Seed Budgets for November 2026
  // Overall monthly budget
  const overallBudgetNov = await prisma.budget.create({
    data: {
      userId: demoUser.id,
      amount: "55000.00",
      month: 11,
      year: 2026,
      categoryId: null, // Overall budget
    },
  });

  // Food budget: limit 10,000 (spent is 5200 + 3100 + 1900 = 10,200 -> Exceeded!)
  const foodCatId = categoryMap.get("Food & Dining")!;
  const foodBudgetNov = await prisma.budget.create({
    data: {
      userId: demoUser.id,
      amount: "10000.00",
      month: 11,
      year: 2026,
      categoryId: foodCatId,
    },
  });

  // Transport budget: limit 2,500 (spent is 2200 -> 88% -> Approaching!)
  const transportCatId = categoryMap.get("Transport")!;
  const transportBudgetNov = await prisma.budget.create({
    data: {
      userId: demoUser.id,
      amount: "2500.00",
      month: 11,
      year: 2026,
      categoryId: transportCatId,
    },
  });

  // Utilities budget: limit 6,000 (spent is 4399 -> 73.3% -> Safe)
  const utilitiesCatId = categoryMap.get("Utilities")!;
  await prisma.budget.create({
    data: {
      userId: demoUser.id,
      amount: "6000.00",
      month: 11,
      year: 2026,
      categoryId: utilitiesCatId,
    },
  });

  // Rent budget: limit 22,000 (spent is 22,000 -> 100% -> Exceeded)
  const rentCatId = categoryMap.get("Rent & Housing")!;
  const rentBudgetNov = await prisma.budget.create({
    data: {
      userId: demoUser.id,
      amount: "22000.00",
      month: 11,
      year: 2026,
      categoryId: rentCatId,
    },
  });

  console.log("✅ Seeded monthly category & overall budgets for November 2026.");

  // 6. Seed Notifications for November
  // Approaching notification for Transport (88%)
  await prisma.notification.create({
    data: {
      userId: demoUser.id,
      budgetId: transportBudgetNov.id,
      threshold: NotificationThreshold.APPROACHING_80,
      month: 11,
      year: 2026,
      message: "Transport spending has reached 88% of your monthly budget (₹2,200.00 of ₹2,500.00).",
      isRead: false,
    },
  });

  // Exceeded notification for Food & Dining (102%)
  await prisma.notification.create({
    data: {
      userId: demoUser.id,
      budgetId: foodBudgetNov.id,
      threshold: NotificationThreshold.EXCEEDED_100,
      month: 11,
      year: 2026,
      message: "Food & Dining spending has exceeded your monthly budget (₹10,200.00 of ₹10,000.00)!",
      isRead: false,
    },
  });

  // Exceeded notification for Rent & Housing (100%)
  await prisma.notification.create({
    data: {
      userId: demoUser.id,
      budgetId: rentBudgetNov.id,
      threshold: NotificationThreshold.EXCEEDED_100,
      month: 11,
      year: 2026,
      message: "Rent & Housing spending has reached 100% of your monthly limit (₹22,000.00 of ₹22,000.00).",
      isRead: true, // Marked read for demo variety
    },
  });

  console.log("✅ Seeded sample notifications for approaching and exceeded budgets.");
  console.log("🎉 SpendWise database seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
