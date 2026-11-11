# SpendWise – Entity Relationship (ER) Diagram & Data Dictionary
**Course:** Bachelor of Computer Applications (BCA) Final-Year Project  
**System:** SpendWise – A Web-Based Personal Expense Management System  
**Database Engine:** MySQL 8.x (Portable to PostgreSQL)  
**ORM:** Prisma ORM  

---

## 1. Mermaid Entity-Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ CATEGORY : "creates/owns"
    USER ||--o{ TRANSACTION : "records"
    USER ||--o{ BUDGET : "configures"
    USER ||--o{ NOTIFICATION : "receives"

    CATEGORY ||--o{ TRANSACTION : "categorizes"
    CATEGORY ||--o{ BUDGET : "budgeted_in"
    BUDGET ||--o{ NOTIFICATION : "generates"

    USER {
        string id PK "cuid() primary key"
        string name "User full name (VarChar 100)"
        string email UK "Unique email (VarChar 191)"
        string passwordHash "Bcrypt hashed password (VarChar 255)"
        datetime createdAt "Creation timestamp"
        datetime updatedAt "Auto-updated timestamp"
    }

    CATEGORY {
        string id PK "cuid() primary key"
        string name "Category name (VarChar 50)"
        enum type "INCOME or EXPENSE"
        string color "Hex color code e.g. #14284B"
        boolean isDefault "True if system-seeded"
        string userId FK "References USER(id) ON DELETE CASCADE"
        datetime createdAt "Creation timestamp"
        datetime updatedAt "Auto-updated timestamp"
    }

    TRANSACTION {
        string id PK "cuid() primary key"
        decimal amount "Decimal(12,2) Monetary value"
        enum type "INCOME or EXPENSE"
        date date "Transaction date (Date)"
        string note "Optional description (VarChar 255)"
        string userId FK "References USER(id) ON DELETE CASCADE"
        string categoryId FK "References CATEGORY(id) ON DELETE RESTRICT"
        datetime createdAt "Creation timestamp"
        datetime updatedAt "Auto-updated timestamp"
    }

    BUDGET {
        string id PK "cuid() primary key"
        decimal amount "Decimal(12,2) Monthly limit"
        int month "Target month (1 - 12)"
        int year "Target year (e.g. 2026)"
        string userId FK "References USER(id) ON DELETE CASCADE"
        string categoryId FK "Nullable: null indicates Overall Monthly Budget"
        datetime createdAt "Creation timestamp"
        datetime updatedAt "Auto-updated timestamp"
    }

    NOTIFICATION {
        string id PK "cuid() primary key"
        string userId FK "References USER(id) ON DELETE CASCADE"
        string budgetId FK "References BUDGET(id) ON DELETE SET NULL"
        enum threshold "APPROACHING_80 or EXCEEDED_100"
        int month "Billing month (1 - 12)"
        int year "Billing year (e.g. 2026)"
        string message "Descriptive alert text (VarChar 500)"
        boolean isRead "Read status flag (default false)"
        datetime createdAt "Creation timestamp"
        datetime updatedAt "Auto-updated timestamp"
    }
```

---

## 2. Comprehensive Entity Data Dictionary

### Entity 1: `User` (Table: `users`)
Represents an authenticated registered user account. Every business entity in SpendWise is partitioned strictly by `userId`.

| Field | Data Type | Nullable | Constraints & Indexes | Default | Description |
|---|---|---|---|---|---|
| `id` | `VARCHAR(191)` | No | `PRIMARY KEY` (CUID) | Generated | Unique identifier for the user account |
| `name` | `VARCHAR(100)` | No | None | None | Full name of the user |
| `email` | `VARCHAR(191)` | No | `UNIQUE INDEX` | None | User's unique login email address |
| `passwordHash` | `VARCHAR(255)` | No | None | None | One-way salted Bcrypt hash of user password (12 salt rounds) |
| `createdAt` | `DATETIME(3)` | No | None | `CURRENT_TIMESTAMP(3)` | Account registration timestamp |
| `updatedAt` | `DATETIME(3)` | No | None | Auto-updated | Last profile modification timestamp |

---

### Entity 2: `Category` (Table: `categories`)
Classification entity for transactions and budgets. Differentiates between `INCOME` and `EXPENSE` streams.

| Field | Data Type | Nullable | Constraints & Indexes | Default | Description |
|---|---|---|---|---|---|
| `id` | `VARCHAR(191)` | No | `PRIMARY KEY` (CUID) | Generated | Unique identifier for the category |
| `name` | `VARCHAR(50)` | No | Compound Unique `(userId, name, type)` | None | Name of category (e.g. Food & Dining, Salary) |
| `type` | `ENUM('INCOME', 'EXPENSE')` | No | None | None | Type of financial flow this category classifies |
| `color` | `VARCHAR(7)` | No | Valid `#RRGGBB` | None | Hexadecimal color code used in reports and badges |
| `isDefault` | `BOOLEAN` | No | None | `false` | True if seeded automatically during user registration |
| `userId` | `VARCHAR(191)` | No | `FOREIGN KEY` -> `users(id)`, `INDEX(userId)` | None | Owner user ID (`ON DELETE CASCADE`) |
| `createdAt` | `DATETIME(3)` | No | None | `CURRENT_TIMESTAMP(3)` | Timestamp when category was created |
| `updatedAt` | `DATETIME(3)` | No | None | Auto-updated | Timestamp when category was last modified |

*Note:* Deletion of a category is protected with `ON DELETE RESTRICT` via the `transactions` relation to prevent orphaned financial records.

---

### Entity 3: `Transaction` (Table: `transactions`)
Financial record entity representing a single income or expense event.

| Field | Data Type | Nullable | Constraints & Indexes | Default | Description |
|---|---|---|---|---|---|
| `id` | `VARCHAR(191)` | No | `PRIMARY KEY` (CUID) | Generated | Unique transaction identifier |
| `amount` | `DECIMAL(12, 2)` | No | Must be > 0 | None | Monetary value in INR. Stored with fixed decimal precision |
| `type` | `ENUM('INCOME', 'EXPENSE')` | No | None | None | Income inflow or expense outflow |
| `date` | `DATE` | No | `INDEX(userId, date)` | None | Transaction execution date (stored UTC midnight) |
| `note` | `VARCHAR(255)` | Yes | None | `NULL` | Optional user description / remarks |
| `userId` | `VARCHAR(191)` | No | `FOREIGN KEY` -> `users(id)`, `INDEX(userId)` | None | Scoped user identifier (`ON DELETE CASCADE`) |
| `categoryId` | `VARCHAR(191)` | No | `FOREIGN KEY` -> `categories(id)`, `INDEX(userId, categoryId)` | None | Associated category (`ON DELETE RESTRICT`) |
| `createdAt` | `DATETIME(3)` | No | None | `CURRENT_TIMESTAMP(3)` | Record creation timestamp |
| `updatedAt` | `DATETIME(3)` | No | None | Auto-updated | Record last update timestamp |

---

### Entity 4: `Budget` (Table: `budgets`)
Spending limitation defined for a calendar month and year. Supports both category-specific limits and an overall monthly limit.

| Field | Data Type | Nullable | Constraints & Indexes | Default | Description |
|---|---|---|---|---|---|
| `id` | `VARCHAR(191)` | No | `PRIMARY KEY` (CUID) | Generated | Unique budget configuration identifier |
| `amount` | `DECIMAL(12, 2)` | No | Must be > 0 | None | Target monthly spending ceiling in INR |
| `month` | `INT` | No | 1 through 12 | None | Calendar month (1 = January, 12 = December) |
| `year` | `INT` | No | e.g. 2026 | None | Calendar year |
| `userId` | `VARCHAR(191)` | No | `FOREIGN KEY` -> `users(id)`, `INDEX(userId, month, year)` | None | Scoped user identifier (`ON DELETE CASCADE`) |
| `categoryId` | `VARCHAR(191)` | Yes | `FOREIGN KEY` -> `categories(id)` | `NULL` | Category identifier. If `NULL`, represents the **Overall Monthly Budget** |
| `createdAt` | `DATETIME(3)` | No | None | `CURRENT_TIMESTAMP(3)` | Timestamp when budget was created |
| `updatedAt` | `DATETIME(3)` | No | None | Auto-updated | Timestamp when budget was last modified |

*Constraints:* `@@unique([userId, categoryId, month, year])` ensures only one limit exists per category (or overall) per billing cycle.

---

### Entity 5: `Notification` (Table: `notifications`)
In-app alert records dispatched automatically by the server-side budget threshold engine.

| Field | Data Type | Nullable | Constraints & Indexes | Default | Description |
|---|---|---|---|---|---|
| `id` | `VARCHAR(191)` | No | `PRIMARY KEY` (CUID) | Generated | Unique notification record identifier |
| `userId` | `VARCHAR(191)` | No | `FOREIGN KEY` -> `users(id)`, `INDEX(userId, isRead)` | None | Recipient user identifier (`ON DELETE CASCADE`) |
| `budgetId` | `VARCHAR(191)` | Yes | `FOREIGN KEY` -> `budgets(id)` | `NULL` | Associated budget record (`ON DELETE SET NULL`) |
| `threshold` | `ENUM('APPROACHING_80', 'EXCEEDED_100')` | No | None | None | Trigger condition (80% approaching or 100% exceeded) |
| `month` | `INT` | No | 1 through 12 | None | Billing month for the evaluated budget |
| `year` | `INT` | No | e.g. 2026 | None | Billing year for the evaluated budget |
| `message` | `VARCHAR(500)` | No | None | None | Human-readable alert notification text |
| `isRead` | `BOOLEAN` | No | `INDEX(userId, isRead)` | `false` | Read status flag for unread counter badge |
| `createdAt` | `DATETIME(3)` | No | `INDEX(userId, createdAt)` | `CURRENT_TIMESTAMP(3)` | Notification dispatch timestamp |
| `updatedAt` | `DATETIME(3)` | No | None | Auto-updated | Timestamp of status modification |

*De-duplication Guarantee:* `@@unique([userId, budgetId, threshold, month, year])` mathematically prevents duplicate alerts from ever being inserted for the same threshold within the same billing month.
