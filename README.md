# PetCare Hub — Full-Stack Smart Pet Care Platform

**PetCare Hub** is a full-stack web application unifying **Pet Healthcare & Veterinary Appointments**, **Pet Services Booking**, **Pet Adoption**, and **Pet Marketplace Commerce** (with Shopping Cart, Atomic Orders, Mock Payment, Real-Time Notifications, and Platform Administration) across six role-based workspaces.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Front-End** | React 18, React Router 7, Vite 6, Lucide React, CSS3 |
| **Back-End** | Node.js, Express 5, TypeScript, bcryptjs, JWT (`jsonwebtoken`), CORS |
| **Database & ORM** | PostgreSQL 18 (requires PostgreSQL 15+), Prisma 8 (`@prisma/orm-postgres`) |
| **Testing** | Node.js Test Runner (`tsx --test`), real PostgreSQL integration test suite (9 suites / 15 tests) |

---

## Implemented Modules & Features

1. **Authentication, Roles & Security (`/api/auth`, `/api/admin`)**
   - Bcrypt password hashing (cost 12) and signed JWT tokens.
   - 6 roles: `PET_OWNER`, `VETERINARIAN`, `SERVICE_PROVIDER`, `SHELTER_STAFF`, `PET_SHOP_OWNER`, `ADMINISTRATOR`.
   - Self-registration as `ADMINISTRATOR` is blocked (`403`).
   - Authentication middleware verifies live database `status` (`ACTIVE`/`SUSPENDED`) and `role` on every protected request so suspensions and role changes take effect immediately.
2. **Pet Profiles, Medical Records & Vet Appointments (`/api/pets`, `/api/medical-records`, `/api/appointments`)**
   - Pet Owner CRUD for pet profiles with strict `ownerId` isolation (persisted in PostgreSQL).
   - Veterinarian patient roster, clinical Medical Record authoring (with owner notifications), and owner Healthcare history viewer.
   - Live clinic availability management and transactional slot booking (`SELECT ... FOR UPDATE` lock preventing double-booking), confirmation, decline, reschedule proposals, and cancellation.
3. **Pet Services & Bookings (`/api/services`)**
   - Public searchable/filterable service catalog (Grooming, Walking, Training, Health, Care, Boarding).
   - Service Provider service CRUD and live booking management (accept, decline, reschedule, confirmed EGP revenue).
   - Pet Owner service booking with past-date validation, reschedule confirmation, and cancellation.
4. **Pet Adoption (`/api/adoption`)**
   - Public browsing of `AVAILABLE` animals (automatically hiding `PENDING_MODERATION` and `REJECTED` listings).
   - 3-step Adoption Application with row-level locking (`FOR UPDATE`), duplicate active application protection, shelter-scoped review, reschedule confirmation, and atomic `ADOPTED` listing transition.
5. **Pet Marketplace, Cart, Orders & Mock Payment (`/api/marketplace`, `/api/cart`, `/api/orders`, `/api/payments`)**
   - Pet Shop catalog management, atomic stock adjustments (`FOR UPDATE`), low-stock alerts (`< 10` units), and Best Sellers analytics.
   - Persistent database Shopping Cart, atomic checkout locking cart and sorted products (`FOR UPDATE`) with server-computed integer-cents totals, and strict forward-only Order state machine (`PENDING -> PAID -> PROCESSING -> READY_TO_SHIP -> SHIPPED -> DELIVERED`).
   - Pre-delivery cancellation atomically restores product stock and refunds paid orders.
   - Deterministic Mock Payment simulator (`MOCK_CARD`, `MOCK_WALLET`, `CASH_ON_DELIVERY`, `PAY_AT_PICKUP`); card ending `0000` simulates a declined payment for retry testing, any other 4 digits succeed and issue a `MOCK-PAY-*` transaction reference.
6. **Notifications & Admin Governance (`/api/notifications`, `/api/admin`)**
   - Transactional in-app notifications with unread badge counts, mark read / mark all read, and delete.
   - Admin KPI dashboard, user search/role/suspension management (with self-lockout guard), listing/product moderation, payment refunds, and system-wide announcement broadcasts.

---

## Prerequisites

- **Node.js** v20+ (tested on Node.js v26 LTS)
- **PostgreSQL** 15+ (tested on PostgreSQL 18 via Docker or local installation)

---

## Environment Setup

### 1. Start PostgreSQL 18 (Docker example)

If you use Docker Desktop, start a PostgreSQL 18 container (or start your existing `petcare-hub-postgres` container):

```bash
docker run -d \
  --name petcare-hub-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=YOUR_PASSWORD \
  -e POSTGRES_DB=PetCareHub_DB \
  -p 5432:5432 \
  postgres:18
```

If the container already exists:

```bash
docker start petcare-hub-postgres
```

### 2. Configure Environment Variables

Create `backend/.env` from `backend/.env.example`:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/PetCareHub_DB"
JWT_SECRET="replace-with-a-strong-random-secret-key"
PORT=5000
CLIENT_URL="http://localhost:5173"
```

*(Optional)* Create `frontend/.env` from `frontend/.env.example` if your backend runs on a non-default URL:

```env
VITE_API_URL="http://localhost:5000/api"
```

---

## Installation, Migration & Running Locally

### 1. Backend Setup & Launch

```bash
cd backend
npm install
npx prisma db migrate
npx prisma db verify
npm run seed
npm run dev
```

The Express 5 API starts on **`http://localhost:5000`**.
- Health check: `GET http://localhost:5000/api/health`
- Database health check: `GET http://localhost:5000/api/health/database`

### 2. Frontend Setup & Launch (in a second terminal)

```bash
cd frontend
npm install
npm run dev
```

The React 18 / Vite 6 app opens on **`http://localhost:5173`**.

---

## Seeded Demo Accounts (PostgreSQL)

Run `npm run seed` inside `backend/` to ensure all six demo accounts, 12 adoptable animals, 16 marketplace products, 8 pet services, default vet clinic hours, and sample pet **Max** are seeded idempotently.

**Password for all seeded demo accounts:** `PetCare123`

| Role | Name | Email | Workspace Route |
|---|---|---|---|
| Pet Owner | Ahmed Mohamed | `owner@petcarehub.demo` | `/owner/dashboard` |
| Veterinarian | Dr. Mariam Ahmed | `vet@petcarehub.demo` | `/veterinarian/dashboard` |
| Shelter Staff | Sara Mahmoud | `shelter@petcarehub.demo` | `/shelter/dashboard` |
| Pet Shop Owner | Omar Khaled | `shop@petcarehub.demo` | `/shop/dashboard` |
| Service Provider | Nour Ali | `provider@petcarehub.demo` | `/provider/dashboard` |
| Administrator | Youssef Ibrahim | `admin@petcarehub.demo` | `/admin/dashboard` |

---

## Verification & Automated Tests

Run from `backend/`:

```bash
# 1. Verify PostgreSQL schema matches Prisma 8 contract
npx prisma db verify

# 2. Strict TypeScript type checking
npm run typecheck

# 3. Full PostgreSQL integration, concurrency & 6-role RBAC test suite
npm test
```

Run from `frontend/`:

```bash
# Production bundle verification
npm run build
```

---

## Project Structure

```text
PetCare-Hub/
├── backend/
│   ├── migrations/              # Prisma 8 contract-first additive SQL migrations
│   ├── src/
│   │   ├── app.ts               # Express 5 app, CORS, and mounted API routes
│   │   ├── server.ts            # HTTP server entrypoint (port 5000)
│   │   ├── prisma/              # contract.prisma, contract.json, contract.d.ts, db.ts, seed.ts
│   │   ├── utils/               # AppError, strict numeric/money parsers, error handler
│   │   └── modules/             # auth, pets, medical-records, appointments, services,
│   │                            # adoption, marketplace, cart, orders, payments, notifications, admin
│   ├── tests/integration/       # 9 real-PostgreSQL integration & security test suites
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/          # Layout shells, ProtectedRoute, NotificationsBell, UI cards
│   │   ├── context/             # AuthContext (JWT session persistence)
│   │   ├── pages/               # Home, Auth, Pets, Healthcare, Appointments, Services,
│   │   │                        # Adoption, Marketplace, Cart, Checkout & all 6 Dashboards
│   │   ├── services/api.js      # Centralized REST API client
│   │   └── styles/global.css    # Responsive styling
│   └── .env.example
└── README.md
```
