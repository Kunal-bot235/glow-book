# GlowBook — Hyperlocal Salon Booking Platform

A full-stack MVP for discovering nearby salons and booking appointments with stylists. Supports two roles: **Customer** and **Stylist/Salon Owner**.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000?style=flat&logo=next.js)
![Express](https://img.shields.io/badge/Express-000?style=flat&logo=express)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat&logo=prisma)

## Quick Start

### Prerequisites
- Node.js ≥ 18
- npm ≥ 9

### 1. Backend
```bash
cd backend
npm install
npx prisma migrate dev --name init   # creates SQLite DB + seeds data
npm run dev                            # starts API on http://localhost:3001
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev    # starts Next.js on http://localhost:3000
```

### Demo Accounts
| Role     | Email               | Password     |
|----------|---------------------|-------------|
| Customer | priya@example.com   | password123 |
| Customer | rahul@example.com   | password123 |
| Stylist  | vikram@example.com  | password123 |
| Stylist  | arjun@example.com   | password123 |

---

## Architecture

```
salon-booking/
├── backend/               # Express + TypeScript API
│   ├── prisma/
│   │   ├── schema.prisma  # Data models (SQLite)
│   │   └── seed.ts        # Demo data seeder
│   └── src/
│       ├── index.ts       # Server entry point
│       ├── middleware/
│       │   └── auth.ts    # JWT auth + role-based access
│       ├── lib/
│       │   └── slots.ts   # Slot generation algorithm
│       └── routes/
│           ├── auth.routes.ts
│           ├── salon.routes.ts
│           ├── booking.routes.ts
│           ├── stylist.routes.ts
│           └── notification.routes.ts
└── frontend/              # Next.js 14 + Tailwind CSS
    └── src/
        ├── app/           # App Router pages
        │   ├── login/     # Auth pages
        │   ├── register/
        │   ├── salons/    # Salon listing + detail
        │   ├── bookings/  # Customer bookings
        │   └── dashboard/ # Stylist dashboard
        ├── components/    # Navbar, etc.
        ├── context/       # AuthContext
        └── lib/           # API client
```

## Key Features

### Customer Flow
1. **Browse salons** — filter by city, search, Men/Women/Kids
2. **3-step booking** — Select service → Pick slot → Choose type & confirm
3. **My bookings** — view upcoming/past, cancel before deadline

### Stylist Flow
1. **Dashboard** — today's schedule, upcoming bookings, stats
2. **Manage services** — add/edit services with pricing
3. **Working hours** — configure start/end time and slot duration
4. **Walk-ins** — manually add offline bookings

### Booking Types
| Type     | Pricing   | Description                   |
|----------|-----------|-------------------------------|
| Saver    | 15% off   | Queue-based, flexible timing  |
| Standard | Regular   | Guaranteed time slot          |
| Priority | +50%      | Premium fast confirmation     |

---

## Slot Booking Algorithm

```
generateSlots(stylist, date, serviceDuration):

  1. Generate time windows from workStartTime to workEndTime
     in 30-minute increments, each of length = serviceDuration

  2. Fetch existing CONFIRMED/WALKIN bookings for this
     stylist + date from the database

  3. For each generated slot:
     - If it overlaps any existing booking → mark as "booked"
     - Otherwise → mark as "available"

  4. Return array of { startTime, endTime, status }
```

### Double-Booking Prevention
Booking creation uses a **Prisma transaction**:
1. Check for any overlapping confirmed bookings within the transaction
2. If conflict found → reject with 409 Conflict
3. If clear → create the booking
4. Database-level `@@unique([stylistId, date, startTime])` as safety net

### Cancellation
- **Saver** bookings: 4-hour cancellation window before slot
- **Standard/Priority**: 2-hour cancellation window
- Cancelled slots immediately become available for rebooking

---

## API Reference

### Auth
| Method | Endpoint           | Auth | Description          |
|--------|-------------------|------|----------------------|
| POST   | /api/auth/register | ❌   | Register with role   |
| POST   | /api/auth/login    | ❌   | Login, returns JWT   |
| GET    | /api/auth/me       | ✅   | Current user profile |

### Salons
| Method | Endpoint          | Auth | Params                       |
|--------|------------------|------|------------------------------|
| GET    | /api/salons       | ❌   | ?city=&search=&forMen=true   |
| GET    | /api/salons/:id   | ❌   | Salon detail + stylists      |

### Bookings
| Method | Endpoint                    | Auth | Description             |
|--------|-----------------------------|------|-------------------------|
| GET    | /api/bookings/slots         | ❌   | ?stylistId=&date=&serviceDuration= |
| POST   | /api/bookings               | ✅🧑  | Create booking          |
| GET    | /api/bookings/my            | ✅   | My bookings             |
| PATCH  | /api/bookings/:id/cancel    | ✅   | Cancel booking          |

### Stylist
| Method | Endpoint                          | Auth  | Description       |
|--------|-----------------------------------|-------|-------------------|
| GET    | /api/stylist/dashboard             | ✅💇  | Dashboard data    |
| PATCH  | /api/stylist/hours                 | ✅💇  | Update hours      |
| GET    | /api/stylist/services              | ✅💇  | List services     |
| POST   | /api/stylist/services              | ✅💇  | Add service       |
| POST   | /api/stylist/walkin                | ✅💇  | Add walk-in       |
| PATCH  | /api/stylist/bookings/:id/cancel   | ✅💇  | Cancel booking    |
| PATCH  | /api/stylist/bookings/:id/complete | ✅💇  | Complete booking  |

### Notifications
| Method | Endpoint                     | Auth | Description      |
|--------|------------------------------|------|------------------|
| GET    | /api/notifications           | ✅   | List (50 latest) |
| PATCH  | /api/notifications/:id/read  | ✅   | Mark as read     |
| PATCH  | /api/notifications/read-all  | ✅   | Mark all read    |

---

## Database Schema (SQLite via Prisma)

**6 tables**: User, Salon, Stylist, Service, Booking, Notification

Key constraints:
- `Booking: @@unique([stylistId, date, startTime])` — prevents double booking
- `Stylist.userId` — unique, one stylist profile per user
- Role enforced at application level: `CUSTOMER` or `STYLIST`

## Switching to PostgreSQL

To use PostgreSQL in production, update `prisma/schema.prisma`:
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```
And set `DATABASE_URL` in `.env` to your Postgres connection string. Then re-run:
```bash
npx prisma migrate dev --name postgres
```

## License
MIT
