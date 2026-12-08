# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Set A)  
**Roll Number:** 24DCS033 | **Batch:** A

## Project Overview
SwiftParcel is a full-stack courier booking and parcel tracking application built with React (Vite + React Router v6), Express.js, MongoDB (Mongoose), JWT + bcrypt authentication, `node-cache`, and Node.js `EventEmitter`.

### Key Features
- **Authentication & Role Guards:** Customer sign-in/registration with inline validation, show/hide password, 1-hour JWT session handling (with expired-session notification), protected routes, and role-based access (`/agent` restricted to `agent` role).
- **Parcel Booking (`/book`):** Pickup hub selector, Standard vs. Express service cards, live derived shipping-label preview (`round(50 + 20 × weightKg)` and `× 1.5` for Express), authoritative server-side pricing, and copyable tracking ID.
- **My Parcels (`/my-parcels`):** Connected 4-stage progress tracker (`Booked → In transit → Out for delivery → Delivered`, plus `Cancelled`), clickable summary filter cards synced with the status filter dropdown, client-side search by tracking ID or city, loading skeletons, retry on error, and confirmation modal for cancelling `booked` parcels.
- **Agent Panel (`/agent`):** Lazy-loaded (`React.lazy` + `Suspense`) operations panel for sequential parcel status updates and hub availability toggling (invalidating the hub cache).
- **404 Page:** Dedicated not-found route (`*`) with navigation back to the user's dashboard or sign-in.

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
| **Before Lazy Loading** (temporary static import, measured 2026-12-08) | `197.68 kB` | `62.70 kB` | None (bundled into main) |
| **After Lazy Loading** (`React.lazy`, measured 2026-12-08) | `195.72 kB` | `62.63 kB` | `3.29 kB` (`1.39 kB` gzip) |

---

## Hub Cache Performance (`GET /api/v1/hubs`)

### Supplementary Node fetch timings
The following earlier measurements used a local Node `fetch` script against Express + MongoDB with `node-cache` (`stdTTL: 60`, key `hubs:all`). They are supplementary only; the exam's three MISS and three HIT **Postman** timings remain to be measured.

| Sample | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| :--- | :--- | :--- |
| Reading 1 | `25.91` | `0.98` |
| Reading 2 | `3.19` | `0.81` |
| Reading 3 | `2.51` | `0.88` |
| **Average** | **`10.54 ms`** | **`0.89 ms`** |

**Interpretation:** Serving the hub list from in-memory `node-cache` eliminated the MongoDB round-trip and reduced average response time by ~91.6% (`10.54 ms` on MISS down to `0.89 ms` on HIT).

### Postman timings — incomplete (one pair captured)

| Sample | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| :--- | :--- | :--- |
| Reading 1 | `192` | `12` |
| Reading 2 | Pending | Pending |
| Reading 3 | Pending | Pending |
| **Average** | **Not calculated** | **Not calculated** |

Only one genuine Postman pair has been captured so far: MISS 192 ms, then immediate HIT 12 ms. The two remaining pairs and three-sample averages are not verified. In Postman, record two additional pairs from `GET /api/v1/hubs`; after each HIT, wait at least 60 seconds or invalidate the cache with an authorized agent hub toggle before the next MISS. Calculate averages from all three Postman values before submission. In the single observed pair, the HIT was 180 ms faster; this one sample does not establish typical performance.

---

## Scaling Analysis (3 Backend Instances Behind a Load Balancer)
If three Express instances run behind a load balancer, **in-memory `node-cache` breaks cache consistency** because each instance maintains its own isolated memory—an agent invalidating `hubs:all` on Instance A leaves stale data on Instances B and C until their 60s TTL expires. Similarly, **in-process `EventEmitter` notifications are confined to the single Node.js process** that handled the booking and are lost if that process crashes before the 2-second timer completes. To keep the API tier **stateless** and horizontally scalable, replace `node-cache` with a shared external store like **Redis**, and offload `parcel-booked` events to a **durable message queue and worker** (e.g., BullMQ/Redis, RabbitMQ, or SQS).
