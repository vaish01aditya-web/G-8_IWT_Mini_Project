# Central Perk — Digital Menu & QR Ordering Web App

A full-stack digital menu, QR-based table ordering, and real-time kitchen/staff management web application built for **Central Perk (90 Bedford Street Café & Kitchen)**.

Customers can scan a table-specific QR code to browse the menu, place orders, track live order status, and download PDF invoices. Staff members can log into a protected portal to manage incoming orders in real time, verify payments, generate table QR codes, and search the permanent receipts archive.

---

## Features

### Customer Experience
- **QR Code Table Entry:** Scanning a table QR code (`/?table=<1-20>`) automatically routes directly to the digital menu with the table number pre-selected.
- **Interactive Digital Menu:** Browse categorized items (**Dishes**, **Drinks**, **Subsidiaries**) with dietary indicators (**Veg** / **Non-Veg**) and size/portion variants.
- **Cart & Billing:** Live cart drawer with automatic **5% GST** calculation and mobile floating checkout bar.
- **Order Placement & Payment Options:** Supports **UPI**, **Card**, and **Cash/Counter** payment methods. Orders are created securely on the server with `NEW` order status and `PENDING` payment status until verified by staff.
- **Real-Time Order Tracking:** Instant status updates (`NEW` → `PREPARING` → `READY` → `COMPLETED`) via Socket.io rooms scoped to each order token (`CP-101`, `CP-102`, ...).
- **Digital & PDF Invoices:** View itemized receipts with receipt numbers (`RCPT-YYYY-XXXX`) and transaction references, and download formatted PDF invoices.

### Staff Portal
- **Role-Based Authentication:** JWT-secured login (`/staff/login`) with protected dashboard routes (`/staff/dashboard`).
- **Live Order Queue:** Real-time order notifications via Socket.io with audio alerts.
- **Order & Payment Controls:** Advance order statuses (`NEW`, `PREPARING`, `READY`, `COMPLETED`) and mark pending orders as `PAID`.
- **QR Code Generator:** Generate and download/print table-specific QR codes for Tables 1–20.
- **Bills & Receipts Archive:** Searchable and filterable history of all bills (by token, receipt number, transaction ref, table number, payment status, or date) with revenue summaries.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS v4, React Router v7, Lucide React |
| **Real-Time** | Socket.io & Socket.io Client |
| **PDF & QR** | `jspdf`, `jspdf-autotable`, `qrcode.react` |
| **Backend** | Node.js, Express 4, `cors`, `dotenv` |
| **Database** | PostgreSQL (`pg`) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |

---

## Project Structure

```text
.
├── index.html                  # App entry HTML
├── package.json                # Frontend dependencies & scripts
├── vite.config.js              # Vite config with /api & /socket.io proxy
├── src/
│   ├── App.jsx                 # Routes (Welcome, Menu, Staff Login/Dashboard)
│   ├── main.jsx                # React root mount
│   ├── index.css               # Tailwind CSS entry
│   ├── components/
│   │   ├── CartDrawer.jsx      # Slide-over shopping tray
│   │   ├── DietaryBadge.jsx    # Veg / Non-Veg indicator
│   │   ├── Header.jsx          # Navigation & cart trigger
│   │   ├── InvoiceModal.jsx    # Receipt preview & PDF download
│   │   ├── ItemCard.jsx        # Menu item card with variant selector
│   │   ├── Menu.jsx            # Menu catalog & filtering
│   │   ├── PaymentModal.jsx    # Payment method selection & checkout
│   │   ├── ProtectedStaffRoute.jsx
│   │   ├── QRGeneratorModal.jsx # Table QR code generator
│   │   ├── StaffDashboard.jsx  # Live orders, status controls & receipts archive
│   │   ├── StaffLogin.jsx      # Staff authentication page
│   │   └── TableConfirmation.jsx
│   ├── context/
│   │   ├── AuthContext.jsx     # Staff auth state
│   │   └── OrderContext.jsx    # Cart & order state
│   ├── data/
│   │   └── menuData.js         # Frontend menu items
│   ├── services/
│   │   ├── api.js              # REST API client
│   │   └── socket.js           # Socket.io client setup
│   └── utils/
│       ├── invoicePdf.js       # PDF invoice generator & currency formatter
│       └── sound.js            # Notification sound helper
└── server/
    ├── index.js                # Express + Socket.io server entry
    ├── package.json            # Backend dependencies & scripts
    ├── .env.example            # Environment variable template
    ├── data/
    │   └── menuCatalog.js      # Server-side authoritative menu pricing
    ├── db/
    │   ├── pool.js             # PostgreSQL connection pool
    │   ├── schema.sql          # Tables, sequences & indexes
    │   └── initDb.js           # Auto-initializes schema & seeds demo staff
    ├── middleware/
    │   └── auth.js             # JWT verification middleware
    ├── routes/
    │   ├── auth.js             # /api/auth/*
    │   ├── orders.js           # /api/orders/*
    │   └── staff.js            # /api/staff/*
    └── utils/
        └── orderSerializer.js  # Order & receipt query helpers
```

---

## Prerequisites

- **Node.js** (v18 or higher recommended)
- **PostgreSQL** (v14 or higher)

---

## Setup & Installation

### 1. Configure & Start the Backend

```bash
cd server
npm install
```

Create a `.env` file inside `server/` based on `server/.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/central_perk
JWT_SECRET=replace_with_a_strong_random_secret
CLIENT_URL=http://localhost:5173
```

Start the backend server (this automatically creates the database if needed, applies `schema.sql`, and seeds the default staff accounts):

```bash
npm run dev
# or for production:
npm start
```

The API will run at `http://localhost:5000`.

### 2. Start the Frontend

Open a new terminal in the project root directory:

```bash
npm install
npm run dev
```

The web app will be available at `http://localhost:5173`. Vite automatically proxies `/api` and `/socket.io` requests to `http://localhost:5000`.

---

## Default Staff Accounts

The following demo accounts are seeded automatically on server startup (`server/db/initDb.js`):

| Role | Username | Password | Display Name |
| :--- | :--- | :--- | :--- |
| **Cook** | `cook` | `cook123` | Monica Geller (Head Chef) |
| **Receptionist** | `reception` | `reception123` | Gunther Central Perk (Front Desk) |
| **Admin** | `admin` | `admin123` | Rachel Green (Café Manager) |

---

## API Overview

### Health
- `GET /api/health` — Verify server and PostgreSQL connection status.

### Authentication
- `POST /api/auth/login` — Authenticate staff user and receive a JWT (`12h` expiry).
- `GET /api/auth/me` — Get currently authenticated staff profile *(requires Bearer token)*.

### Public Customer Orders
- `POST /api/orders` — Place a new order (validates table `1–20`, calculates subtotal + 5% GST server-side, generates token & receipt).
- `GET /api/orders/receipt/:tokenNumber` — Look up a receipt by order token (e.g., `CP-101`).

### Protected Staff Endpoints *(requires Bearer token)*
- `GET /api/staff/orders` — List orders with optional `status`, `paymentStatus`, and `date` query filters.
- `PATCH /api/staff/orders/:id/payment` — Mark an order and its receipt as `PAID`.
- `PATCH /api/staff/orders/:id/status` — Update order status (`NEW`, `PREPARING`, `READY`, `COMPLETED`).
- `GET /api/staff/receipts` — Query the bills & receipts archive with `search`, `paymentStatus`, and `date` filters plus revenue totals.

---

## Database Schema

PostgreSQL tables defined in `server/db/schema.sql`:

- **`staff_users`** — Staff credentials and roles (`cook`, `receptionist`, `admin`).
- **`orders`** — Order header, token number, table number (`1–20`), totals, payment status, and order status.
- **`order_items`** — Line items linked to each order (`ON DELETE CASCADE`).
- **`bills_receipts`** — Permanent receipt records with `JSONB` item snapshots and payment timestamps.

---

## Available Scripts

### Frontend (Root)
- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally

### Backend (`server/`)
- `npm run dev` — Start server with Node `--watch` mode
- `npm start` — Start server
