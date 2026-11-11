# SpendWise – A Web-Based Personal Expense Management System
**Academic Context:** BCA Final-Year Project  
**Technology Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui, Recharts, MySQL 8.x with Prisma ORM, Zod, Jose & Bcrypt.

---

## 1. Project Overview
SpendWise is a personal expense management and financial intelligence web application built for academic defense in a BCA final-year viva. The project emphasizes:
- **Correctness and Precision:** High-precision monetary calculations using `Decimal(12, 2)` to eliminate IEEE 754 floating-point rounding errors.
- **Relational Integrity:** Clean third-normal-form (3NF) relational design with foreign key constraints, deletion protection (`ON DELETE RESTRICT`), and compound unique indexes.
- **Automated Threshold Engine:** Real-time server-side evaluation of budget spending that automatically generates in-app notifications when approaching (80%) or exceeding (100%) spending targets, with mathematical de-duplication.
- **Interactive Visualizations:** Monthly and yearly analytics using Recharts (category donuts, daily spending patterns, grouped income vs. expense bars, and net savings trendlines).
- **Anti-Slop Fintech Styling:** A professional, distraction-free aesthetic using deep navy primary (`#14284B`), ice blue accents (`#9CC3E6` / `#EAF2FA`), crisp white surfaces, and dark mode support.

---

## 2. Quick Setup & Execution

### Prerequisites
- Node.js v20+ or v22 LTS
- MySQL Server 8.x running locally on port 3306 (or a configured MySQL/PostgreSQL connection string)

### Step-by-Step Installation

```bash
# 1. Clone or navigate to the repository
cd SpendWise

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env if your MySQL credentials differ from root with no password on localhost:3306

# 4. Run Prisma database migrations
npx prisma migrate dev

# 5. Seed the database with demo account & 3 months of realistic sample data
npx prisma db seed

# 6. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 3. Pre-Seeded Viva Demo Account

For testing and live viva defense demonstrations, the seed script automatically provisions:

- **Email:** `demo@spendwise.app`
- **Password:** `Password@123`
- **Seeded Data:**
  - 13 default categories (Salary, Freelance, Food & Dining, Rent & Housing, Transport, Utilities, Shopping, etc.)
  - 36 realistic transactions across September, October, and November 2026
  - Configured monthly budgets (Overall target and individual category limits)
  - Realistic threshold alerts demonstrating both Approaching (80%) and Exceeded (100%) notifications.
  - A convenient **"Fill Viva Demo Credentials"** button on `/login` allows instant autofill during demonstrations.

---

## 4. Key Architectural Decisions (Viva Defense Reference)

### A. Authentication & Session Strategy
- **Mechanism:** Custom lightweight JWT session management utilizing `jose` (stateless signed tokens) + `bcryptjs` (password hashing with 12 salt rounds) stored in an `httpOnly`, `SameSite=Lax`, `Secure` (in production) cookie named `spendwise_session`.
- **Viva Justification:** Unlike third-party OAuth providers or complex abstraction layers, this approach allows complete transparency and auditability during viva questioning. Examiners can inspect how tokens are signed, verified in Next.js middleware, and how server actions enforce user-level data isolation without cross-tenant leakage.

### B. Relational Schema & Portability
- **Datasource:** Configured for MySQL with strict standard SQL relational types (`Decimal(12,2)`, `DateTime`, enums, compound unique keys, and foreign keys).
- **PostgreSQL Switch:** Switching to PostgreSQL requires only changing `provider = "mysql"` to `provider = "postgresql"` in `prisma/schema.prisma` and updating `DATABASE_URL`.

### C. Budget Notification Engine & Deduplication
- **Trigger Points:** Evaluated on every transaction creation, modification, and deletion.
- **Deduplication:** A database compound unique index `@@unique([userId, budgetId, threshold, month, year])` prevents duplicate notifications from ever being inserted for the same threshold and month.

---

## 5. Folder Structure

```
SpendWise/
├── docs/
│   ├── er-diagram.md                  # Mermaid ER diagram and entity data dictionary
│   └── features-vs-abstract.md        # Traceability matrix mapping abstract to code
├── prisma/
│   ├── schema.prisma                  # Normalized Prisma schema (User, Category, Transaction, Budget, Notification)
│   ├── seed.ts                        # Seed script (demo user, default categories, 3 months sample data)
│   └── migrations/                    # Version-controlled SQL migration scripts
├── public/                            # Static assets and icons
├── src/
│   ├── app/
│   │   ├── (auth)/                    # Public auth route group (login, register)
│   │   ├── (dashboard)/               # Authenticated route group (dashboard, transactions, categories, budgets, reports, notifications)
│   │   ├── globals.css                # Tailwind CSS layers, theme variables, tabular numbers
│   │   ├── layout.tsx                 # Root layout with ThemeProvider and Inter font
│   │   └── page.tsx                   # Entry status & redirection page
│   ├── components/
│   │   ├── layout/                    # AppShell sidebar, top navbar, theme toggle
│   │   ├── reports/                   # Recharts visualizations (CategoryDonutChart, DailySpendingChart, etc.)
│   │   └── theme-provider.tsx         # Dark/light mode theme wrapper
│   ├── lib/
│   │   ├── actions/                   # Server Actions with Zod validation (auth, transaction, category, budget, notification)
│   │   ├── auth/                      # Session cookie creation, JWT verification, Bcrypt password hashing
│   │   ├── db/                        # PrismaClient singleton instance
│   │   ├── services/                  # Pure domain logic (budget threshold engine, reporting calculations, rate limiter)
│   │   ├── utils/                     # Currency formatting (Intl en-IN), safe date boundaries, clsx/cn
│   │   └── validations/               # Zod validation schemas for all inputs
│   └── middleware.ts                  # Protected route interception and cookie validation
├── tests/
│   └── unit/                          # Vitest unit test suite (45 unit tests across 10 test files)
├── .env.example                       # Documented environment variables template
├── tailwind.config.ts                 # Design system tokens and fintech color palette
├── tsconfig.json                      # Strict TypeScript compiler configuration
└── package.json                       # Scripts and project dependencies
```

---

## 6. Available Scripts

| Script | Command | Purpose |
|---|---|---|
| `dev` | `npm run dev` | Runs the Next.js development server on `http://localhost:3000` |
| `build` | `npm run build` | Builds optimized production bundle |
| `start` | `npm run start` | Runs production server after build |
| `lint` | `npm run lint` | Runs Next.js ESLint verification |
| `typecheck` | `npm run typecheck` | Runs `tsc --noEmit` to verify TypeScript types |
| `test` | `npm test` | Runs the full Vitest unit test suite |
| `db:migrate` | `npm run db:migrate` | Applies Prisma migrations to MySQL |
| `db:seed` | `npm run db:seed` | Re-seeds database with demo user and sample data |
| `db:studio` | `npm run db:studio` | Launches Prisma Studio GUI for database inspection |

---

## 7. Environment Variables Reference

| Variable | Description | Default / Example |
|---|---|---|
| `DATABASE_URL` | MySQL connection string | `mysql://root:@localhost:3306/spendwise` |
| `JWT_SECRET` | Secret key used for signing session JWTs (min 32 chars) | `spendwise_super_secure_secret_key...` |
| `NEXT_PUBLIC_APP_NAME` | Application display name | `SpendWise` |
| `NEXT_PUBLIC_CURRENCY_CODE`| ISO Currency code | `INR` |
| `NEXT_PUBLIC_CURRENCY_SYMBOL`| Currency symbol for UI display | `₹` |
| `NODE_ENV` | Runtime environment | `development` |

---

## 8. Definition of Done Checklist

- [x] User registration with password hashing and auto-seeded categories
- [x] User login with rate limiting and secure session cookie
- [x] Protected routes with middleware and scoped multi-tenant data access
- [x] Transaction CRUD with amount, date, category, optional note, search, filters, and pagination
- [x] Category CRUD with color tags and deletion protection on linked transactions
- [x] Monthly budget planning (category-specific and overall monthly budget) with progress bars
- [x] Automated budget notifications triggered at 80% (approaching) and 100% (exceeded) with deduplication
- [x] In-app notification center with unread bell counter and mark as read actions
- [x] Monthly report with donut category breakdown, daily spending bars, and top categories table
- [x] Yearly report with grouped income vs. expenses bars, monthly savings line chart, and annual category totals
- [x] Consolidated viva showcase dashboard
- [x] 45 unit tests passing with zero errors
- [x] Zero ESLint warnings or errors, zero TypeScript type errors
