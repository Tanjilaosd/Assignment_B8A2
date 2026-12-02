# EventHive — Event & Ticket Booking Platform API

A modular, layered backend for community events: role-based event organization, public event
discovery, and ticket reservations with real seat-count inventory.

**Stack:** Node.js 22/24 · TypeScript (strict) · Express 5 · PostgreSQL (`pg` Pool, raw
parameterized SQL) · bcrypt · jsonwebtoken · Zod.

---

## 🔗 Links

| | |
| --- | --- |
| GitHub repository | https://github.com/Tanjilaosd/Assignment_B8A2 |
| **Live link** | https://assignment-b8a2.onrender.com |
| **API base** | `https://assignment-b8a2.onrender.com/api/v1` |
| **Interview video 1** | https://drive.google.com/file/d/1B2gOhWI8eonUeWzqrpYA_VjlwESTX9Hi/view?usp=drive_link |
| **Interview video 2** | https://drive.google.com/file/d/1yhD7eo9lXPMjCC91r954S7AGoUxbXH8-/view?usp=drive_link |

> ⚠️ **Before submitting:** verify all links open in an incognito window. Live deployment:
> `https://assignment-b8a2.onrender.com` · API base:
> `https://assignment-b8a2.onrender.com/api/v1`.

---

## What it does

* **Accounts** — sign up / log in with a hashed password and a role (`attendee` or `organizer`).
* **Events** — organizers create, update and delete their own events; anyone can browse and
  search all events (there is no draft/published state).
* **Bookings** — any authenticated user can reserve seats; the price is calculated on the
  server, seats are decremented atomically, and a booking can be cancelled to restore seats.
* **Rules enforced** — organizers cannot book their own events, seats cannot be oversold,
  past events cannot be booked or cancelled, and an event with confirmed bookings cannot be
  deleted.

---

## Setup

### Requirements

* Node.js **22.x** or **24.x**
* A reachable PostgreSQL database (local, Neon, Supabase or Aiven)

### Install & run

```bash
pnpm install                 # or: npm install
cp .env.example .env         # then edit DATABASE_URL / JWT_SECRET
pnpm dev                     # tsx watch -> http://localhost:<PORT>
```

Production build:

```bash
pnpm build                   # tsc + copies sql/ into dist/
pnpm start                   # runs dist/server.js
pnpm db:init                 # optional: create tables without booting the server
```

Tables are created automatically on boot — `sql/001_init.sql` is idempotent, so a fresh
database is ready on first start.

### Scripts

| Script | What it does |
| --- | --- |
| `pnpm dev` | Start with `tsx --watch` (reads `.env`) |
| `pnpm build` | Compile TypeScript to `dist/` and copy SQL assets |
| `pnpm start` | Run the compiled server (`dist/server.js`) |
| `pnpm typecheck` | `tsc --noEmit` in strict mode |
| `pnpm db:init` | Apply `sql/001_init.sql` to the configured database |

### Environment variables

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `DATABASE_URL` | yes | — | `postgresql://user:pass@host:5432/eventhive` |
| `JWT_SECRET` | yes | — | JWT signing secret |
| `JWT_EXPIRES_IN` | no | `7d` | `jsonwebtoken` duration (`7d`, `12h`, `900`) |
| `PORT` | no | `8000` | HTTP port |
| `BCRYPT_SALT_ROUNDS` | no | `10` | constrained to 8–12 |
| `NODE_ENV` | no | `development` | `development` / `test` / `production` |

Copy from [`.env.example`](.env.example). Invalid configuration stops the process with a
field-by-field report instead of failing later at runtime.

---

## Architecture

Feature-based modules, each split into **route → controller → service → repository**:

```
README.md
package.json
tsconfig.json
.env.example
sql/001_init.sql                 # canonical schema (constraints + updated_at triggers)
scripts/
├── db-init.ts                   # apply the schema without starting the server
└── copy-assets.mjs              # copy sql/ into dist/ on build
src/
├── app.ts                       # express app: parsers → routes → 404 → error handler
├── server.ts                    # bootstrap, DB ping, graceful shutdown
├── config/
│   ├── env.ts                   # Zod-validated, immutable configuration
│   └── db.ts                    # pg Pool, Queryable, withTransaction, schema bootstrap
├── middleware/
│   ├── auth.middleware.ts       # accepts "Bearer <t>" and "<t>", attaches req.user
│   ├── validate.middleware.ts   # Zod body/query validation → 400 + field errors
│   ├── error.middleware.ts      # single error envelope, never leaks internals
│   └── not-found.middleware.ts  # unmatched route → 404
├── types/express.d.ts           # `req.user` type augmentation
├── utils/
│   ├── app.error.ts             # AppError + 400/401/403/404/409/500 subclasses
│   ├── sendResponse.ts          # sendResponse / sendSuccess / sendCreated envelopes
│   ├── async.handler.ts         # async route wrapper (rejections → next(err))
│   ├── id.util.ts               # positive-integer route param parser
│   ├── money.ts                 # NUMERIC(10,2) rounding + formatting
│   └── logger.ts                # structured, colorized logger
└── modules/
    ├── auth/     (routes, controller, service, repository, validation, types)
    ├── event/    (… + mapper)
    └── booking/  (… + mapper)
```

### Layers & boundaries

* **Routes** — wire middleware (`authenticate`, `requireRole`, Zod validation, `asyncHandler`).
* **Controllers** — HTTP only: read validated input, call the service, write the envelope.
* **Services** — business rules, ownership checks, transactions.
* **Repositories** — SQL only. Every statement is parameterized (`$1, $2 …`) and accepts a
  `Queryable` (pool *or* transaction client), so the same function works in both contexts.
* **Mappers** — explicit row → DTO mapping: stable key order, ISO-8601 timestamps, and
  `NUMERIC` values rendered as `"1500.00"` strings.

### Error handling

Every handler is wrapped by `asyncHandler`, so a rejected promise reaches the single
4-parameter error middleware. `AppError` subclasses carry a status code; unexpected errors
become `500` with a generic message (no stack traces, no SQL details in responses).

---

## Database

Three tables, all constraints enforced at the database level (not only in application code).

| Table | Columns | Key constraints |
| --- | --- | --- |
| `users` | `id`, `name`, `email`, `password`, `role`, `created_at`, `updated_at` | `email` unique (+ unique index on `lower(email)`), `role IN ('attendee','organizer')`, non-empty `name` |
| `events` | `id`, `title`, `description`, `category`, `date`, `location`, `total_seats`, `available_seats`, `price`, `organizer_id`, `created_at`, `updated_at` | `total_seats > 0`, `0 ≤ available_seats ≤ total_seats`, `price ≥ 0` (`NUMERIC(10,2)`), `organizer_id → users(id)` |
| `bookings` | `id`, `event_id`, `attendee_id`, `tickets_booked`, `total_price`, `status`, `created_at`, `updated_at` | `tickets_booked > 0`, `total_price ≥ 0` (`NUMERIC(10,2)`), `status IN ('confirmed','cancelled')`, FKs `ON DELETE CASCADE` |

`updated_at` is refreshed by a database trigger on every `UPDATE`, in addition to the
explicit `NOW()` writes in the queries.

---

## Authentication & authorization

* JWT payload: `{ "id": <user id>, "role": "<role>" }`.
* Protected endpoints accept **both** header forms:

  ```http
  Authorization: Bearer <JWT_TOKEN>
  Authorization: <JWT_TOKEN>
  ```

* Missing, malformed, expired or invalid token → **401**.
* Valid token but wrong role → **403**.
* After verification the middleware attaches the decoded payload to `req.user`
  (`src/types/express.d.ts` augments Express's `Request` so it compiles under `strict`).
* For `:id` routes the resource is looked up first (**404**), then ownership is checked (**403**).

| Role | Permissions |
| --- | --- |
| `attendee` | register/login · browse & search events · book tickets · view own bookings · cancel own bookings |
| `organizer` | everything an attendee can do, **except** booking their own events (403) · create / update / delete **their own** events |

---

## API reference

Base path: **`/api/v1`**. All request bodies are JSON with `snake_case` keys.

### Conventions

* **Success envelope**

  ```json
  { "success": true, "message": "Operation description", "data": {} }
  ```

* **Error envelope** — `errors[]` is present for validation failures; business-rule failures
  carry only a clear `message`.

  ```json
  {
    "success": false,
    "message": "Validation Error",
    "errors": [{ "field": "tickets_booked", "message": "Must be greater than 0" }]
  }
  ```

* `date` / `created_at` / `updated_at` are ISO-8601 UTC strings; `price` / `total_price` are
  decimal strings with 2 places (`"1500.00"`), matching `NUMERIC(10,2)`.

### Endpoint summary

| # | Method | Path | Access |
| --- | --- | --- | --- |
| 1 | `POST` | `/auth/signup` | Public |
| 2 | `POST` | `/auth/login` | Public |
| 3 | `POST` | `/events` | organizer |
| 4 | `GET` | `/events?search=` | Public |
| 5 | `GET` | `/events/:id` | Public |
| 6 | `PATCH` | `/events/:id` | organizer who owns the event |
| 7 | `DELETE` | `/events/:id` | organizer who owns the event |
| 8 | `POST` | `/bookings` | any authenticated user |
| 9 | `GET` | `/bookings` | any authenticated user (own only) |
| 10 | `PATCH` | `/bookings/:id/cancel` | owner of the booking |

---

### 1. User Registration

`POST /api/v1/auth/signup` — **Public**

`role` is optional and defaults to `attendee`; only `attendee` and `organizer` are accepted.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation failure · `409` email already registered.

---

### 2. User Login

`POST /api/v1/auth/login` — **Public**

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

**200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation failure · `401` invalid email or password (same message for both).

---

### 3. Create Event

`POST /api/v1/events` — **Protected (organizer only)**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

`organizer_id` is taken from the JWT — never from the body. `available_seats` is initialized
to `total_seats`.

**201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer.

---

### 4. Get All Events (optional search)

`GET /api/v1/events` · `GET /api/v1/events?search=TypeScript` — **Public**

`search` is a case-insensitive partial match (`ILIKE`) on `title` **or** `description`.
Without `search`, all events are returned ordered by `created_at` descending (newest first).
An empty result is `200` with `"data": []`.

**200 OK**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

---

### 5. Get Single Event by ID

`GET /api/v1/events/:id` — **Public**

**200 OK** — same shape as above plus a nested `organizer` object:

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid id · `404` event not found.

---

### 6. Update Event

`PATCH /api/v1/events/:id` — **Protected (organizer who created the event)**

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`,
`price` — **at least one** is required. Only the fields present are changed; the `SET` clause
is built dynamically and every value stays parameterized.

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

**Seat adjustment:** when `total_seats` is present,
`available_seats = new_total_seats − confirmed tickets sold`. If the new total is lower than
the tickets already sold → `400`. Without `total_seats`, `available_seats` stays unchanged.
Changing `price` affects only future bookings; existing `total_price` values stay.

**200 OK**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

Errors: `400` validation failure / empty body / `total_seats` below tickets sold · `401` ·
`403` not the owner · `404` event not found.

---

### 7. Delete Event

`DELETE /api/v1/events/:id` — **Protected (organizer who created the event)**

Before deleting, the service checks for bookings with `status = 'confirmed'`. If any exist,
deletion is refused (`400`) to preserve booking history. Otherwise the event is deleted and
its remaining **cancelled** bookings are removed by the cascade.

**200 OK**

```json
{ "success": true, "message": "Event deleted successfully", "data": null }
```

Errors: `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found.

---

### 8. Book Event Tickets

`POST /api/v1/bookings` — **Protected (attendee or organizer)**

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Rules, in order:

1. Event must exist → `404`.
2. `event.organizer_id === req.user.id` → `403` (organizers cannot book their own events).
3. Event date already passed → `400`.
4. `available_seats >= tickets_booked` → otherwise `400` (Sold Out / Insufficient seats).
5. `total_price = event.price × tickets_booked`.
6. `available_seats` is decremented and the booking inserted with `status = 'confirmed'`.

Steps 6–7 run in one transaction that row-locks the event (`SELECT … FOR UPDATE`), so two
concurrent bookings can never oversell the last seats.

**201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Errors: `400` validation failure / insufficient seats / event already passed · `401` ·
`403` organizer booking own event · `404` event not found.

---

### 9. Get User Bookings

`GET /api/v1/bookings` — **Protected (any authenticated user)**

Returns only the bookings of `req.user.id`, newest first, with the event details nested.
An empty list is `200` with `"data": []`.

**200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

Errors: `401` missing/invalid token.

---

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` — **Protected (owner of the booking)**

Rules:

1. Booking must exist → `404`.
2. `booking.attendee_id !== req.user.id` → `403`.
3. Already `cancelled` → `409`.
4. Event date already passed → `400`.
5. Status set to `cancelled` and `tickets_booked` added back to the event's `available_seats`
   (both inside one transaction).

**200 OK**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Errors: `400` invalid id / event already passed · `401` · `403` booking belongs to another
user · `404` booking not found · `409` already cancelled.

---

## Status codes

| Code | Used for |
| --- | --- |
| `200` | successful `GET`, `PATCH`, `DELETE` |
| `201` | successful `POST` that creates a resource |
| `400` | validation failure, invalid id, sold out / insufficient seats, past event, `total_seats` below sold, deletion blocked by confirmed bookings |
| `401` | missing, expired or invalid JWT |
| `403` | wrong role, organizer booking their own event, resource owned by another user |
| `404` | event / booking / route not found |
| `409` | duplicate email, cancelling an already cancelled booking |
| `500` | unexpected server or database failure (generic message, no internals) |

---

## Example flow

```bash
BASE=http://localhost:8000/api/v1

# 1. register an organizer
curl -s -X POST "$BASE/auth/signup" -H 'Content-Type: application/json' \
  -d '{"name":"Sarah Connor","email":"sarah@eventhive.com","password":"securePassword123","role":"organizer"}'

# 2. log in and keep the token
TOKEN=$(curl -s -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"sarah@eventhive.com","password":"securePassword123"}' | jq -r .data.token)

# 3. create an event
curl -s -X POST "$BASE/events" -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" -d '{
    "title":"TypeScript Advanced Architecture",
    "description":"Deep dive into enterprise TS patterns and modular design.",
    "category":"tech","date":"2027-12-10T10:00:00.000Z","location":"Dhaka Tech Hub",
    "total_seats":50,"price":1500.00}'

# 4. browse / search / read one
curl -s "$BASE/events?search=typescript"
curl -s "$BASE/events/1"
```

---

## Deployment (Render + Neon)

1. **Database** — create a PostgreSQL instance on Neon (or Supabase/Aiven) and copy its
   connection string. Keep `?sslmode=require` when the provider requires TLS.
2. **Web service** — on Render: *New → Web Service*, connect this repository.
   * Build command: `pnpm install && pnpm build`
   * Start command: `pnpm start`
   * Node version: 22 or 24
3. **Environment** — set `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV=production`
   (Render injects `PORT` automatically; the server reads it).
4. **Deploy** — the first boot applies `sql/001_init.sql` automatically. Optionally run
   `pnpm db:init` once from a shell.
5. **Verify** — `curl https://<your-service>.onrender.com/api/v1/events` should return
   `{"success":true,"message":"Events retrieved successfully","data":[...]}`.
6. Paste the service URL (e.g. `https://assignment-b8a2.onrender.com`) into the **Live link** row
   at the top of this README, with `/api/v1` as the **API base**.

---

## Interview video

1. https://drive.google.com/file/d/1B2gOhWI8eonUeWzqrpYA_VjlwESTX9Hi/view?usp=drive_link
2. https://drive.google.com/file/d/1yhD7eo9lXPMjCC91r954S7AGoUxbXH8-/view?usp=drive_link

Recorded in landscape, covering two of the suggested topics (JWT authentication flow,
role-based authorization, parameterized queries / SQL injection, connection pooling,
centralized error handling).

---

## Submission checklist

* [x] All 10 endpoints implemented to spec (paths, methods, headers, bodies, responses)
* [x] Layered `route → controller → service → repository` structure
* [x] TypeScript `strict`, Express 5, native `pg` Pool, parameterized SQL only
* [x] bcrypt (8–12 rounds), jsonwebtoken, Zod validation, centralized `AppError` handling
* [x] DB-level `CHECK` / `UNIQUE` / `NOT NULL` / FK constraints + `updated_at` triggers
* [x] `.env.example` and `.gitignore` (no `.env`, `node_modules/` or `dist/` committed)
* [x] **Live deployment URL added above**
* [x] **Interview video links added above**
