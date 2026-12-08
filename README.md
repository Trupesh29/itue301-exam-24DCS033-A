# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Set A)  
**Roll Number:** 24DCS033 | **Batch:** A

## Project Overview
SwiftParc is a full-stack courier booking and parcel tracking application built with React (Vite + React Router), Express.js, MongoDB (Mongoose), JWT + bcrypt authentication, `node-cache`, and Node.js `EventEmitter`. Customers register, sign in, book parcels from operational hubs with live charge estimation (authoritatively recalculated on the server), filter their shipments, and cancel booked parcels. Delivery agents access a lazy-loaded Agent Operations Panel to advance parcel statuses sequentially and toggle hub operational availability (invalidating the hub cache).

---

## Tech Stack
- **Frontend:** React 18, Vite, React Router DOM v6
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Auth & Security:** `jsonwebtoken` (1-hour JWT), `bcrypt`
- **Caching & Events:** `node-cache` (60s TTL), Node.js `EventEmitter`

---

## Setup & Run Instructions

### 1. Prerequisites
- Node.js (v18+ recommended; verified on v24.13.1)
- Local MongoDB running on `127.0.0.1:27017`

### 2. Environment Variables
Create `.env` files from the provided `.env.example` templates (never commit real `.env` files):

**`backend/.env`** (see `backend/.env.example`):
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparc
JWT_SECRET=your_strong_secret_here
```

**`frontend/.env`** (see `frontend/.env.example`):
```env
VITE_API_URL=http://localhost:5000
```

### 3. Install Dependencies & Seed Hubs
```powershell
cd backend
npm install
npm run seed

cd ..\frontend
npm install
```
`npm run seed` seeds 4 hubs into MongoDB (3 operational hubs and 1 non-operational hub: `Surat Maintenance Hub`).

### 4. Start Backend & Frontend
In **Terminal 1 (Backend)**:
```powershell
cd backend
npm start
# or: node server.js
```

In **Terminal 2 (Frontend)**:
```powershell
cd frontend
npm run dev
```

### 5. Creating an Agent Account
Public registration (`POST /api/v1/auth/register`) always assigns the `customer` role. To promote an account to `agent`, update its `role` directly in MongoDB:
```javascript
// In mongosh
use swiftparc
db.customers.updateOne({ email: "agent@swiftparc.test" }, { $set: { role: "agent" } })
```

---

## API Overview & Richardson Maturity Model
The SwiftParc API under `/api/v1/` is at **Richardson Maturity Model Level 2**:
- **Level 0 → Level 1:** Uses distinct resource URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/:id/cancel`, `/api/v1/parcels/:id/status`) rather than a single RPC endpoint.
- **Level 2:** Uses semantic HTTP methods (`GET` for reads, `POST` for creation, `PATCH` for partial state updates) and meaningful HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not implement Level 3 hypermedia controls (HATEOAS links) in responses.

---

## Lazy Loading Bundle Size Comparison (`vite build`)
`AgentPanel` is loaded via `React.lazy(() => import('./pages/AgentPanel'))` with a `<Suspense>` fallback.

| Build Variant | Main JS Bundle (`index-*.js`) | Main JS (gzip) | Separate `AgentPanel` Chunk |
| :--- | :--- | :--- | :--- |
| **Before Lazy Loading** (static import) | `186.24 kB` | `59.62 kB` | None (bundled into main) |
| **After Lazy Loading** (`React.lazy`) | `184.21 kB` | `59.52 kB` | `3.41 kB` (`1.44 kB` gzip) |

---

## Hub Cache Performance (`GET /api/v1/hubs`)
Measured against local Express + MongoDB with `node-cache` (`stdTTL: 60`, key `hubs:all`) using a local Node `fetch` verification script, invalidating via `PATCH /api/v1/hubs/:id` between MISS samples (you may also record equivalent readings in Postman):

| Sample | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| :--- | :--- | :--- |
| Reading 1 | `25.91` | `0.98` |
| Reading 2 | `3.19` | `0.81` |
| Reading 3 | `2.51` | `0.88` |
| **Average** | **`10.54 ms`** | **`0.89 ms`** |

**Interpretation:** Serving the hub list from in-memory `node-cache` eliminated the MongoDB round-trip and reduced average response time by ~91.6% (`10.54 ms` on MISS down to `0.89 ms` on HIT).

---

## Scaling Analysis (3 Backend Instances Behind a Load Balancer)
If three Express instances run behind a load balancer, **in-memory `node-cache` breaks cache consistency** because each instance maintains its own isolated memory—an agent invalidating `hubs:all` on Instance A leaves stale data on Instances B and C until their 60s TTL expires. Similarly, **in-process `EventEmitter` notifications are confined to the single Node.js process** that handled the booking and are lost if that process crashes before the 2-second timer completes. To keep the API tier **stateless** and horizontally scalable, replace `node-cache` with a shared external store like **Redis**, and offload `parcel-booked` events to a **durable message queue and worker** (e.g., BullMQ/Redis, RabbitMQ, or SQS).
