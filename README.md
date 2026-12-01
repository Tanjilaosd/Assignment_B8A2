# EventHive — Event & Ticket Booking Platform API

A modular, layered backend for community events: role-based event organization, public
event discovery, and ticket reservations with real seat-count inventory.

**Stack:** Node.js 22/24 · TypeScript (strict) · Express 5 · PostgreSQL (`pg` Pool, raw
parameterized SQL) · bcrypt · jsonwebtoken · Zod.

---

## Setup

Requires Node.js 22 or 24 and a reachable PostgreSQL database.

```bash
npm install
cp .env.example .env      # then edit DATABASE_URL / JWT_SECRET
npm run dev               # development (tsx watch) -> http://localhost:5000

npm run build && npm start   # compiled output
npm run db:init              # optional: create tables without booting the server
```

Tables are created automatically on boot — `sql/001_init.sql` is idempotent, so a fresh
database is ready on the first start.

### Environment variables

| Variable             | Required | Default       | Notes                                        |
| -------------------- | -------- | ------------- | -------------------------------------------- |
| `DATABASE_URL`       | yes      | —             | `postgresql://user:pass@host:5432/eventhive`  |
| `JWT_SECRET`         | yes      | —             | JWT signing secret                            |
| `JWT_EXPIRES_IN`     | no       | `7d`          | `jsonwebtoken` duration (`7d`, `12h`, `900`)  |
| `PORT`               | no       | `5000`        | HTTP port                                     |
| `BCRYPT_SALT_ROUNDS` | no       | `10`          | constrained to 8–12                           |
| `NODE_ENV`           | no       | `development` | `development` / `test` / `production`         |

Invalid configuration stops the process with a field-by-field report.

---

## Architecture

Feature-based modules, each split into route → controller → service → repository:

```
README.md
package.json
tsconfig.json
sql/001_init.sql                 # canonical schema (constraints + updated_at triggers)
src/
├── app.ts                       # express app: parsers → routes → 404 → error handler
├── server.ts                    # bootstrap + graceful shutdown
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
│   ├── async.handler.ts         # async route wrapper
│   ├── id.util.ts               # positive-integer route param parser
│   ├── money.ts                 # NUMERIC(10,2) rounding + formatting
│   └── logger.ts                # structured, colorized logger
└── modules/
    ├── auth/     (routes, controller, service, repository, validation, types)
    ├── event/    (… + mapper)
    └── booking/  (… + mapper)
```

Boundaries:

* **Controllers** — HTTP only: read validated input, call the service, write the envelope.
* **Services** — business rules, ownership checks, transactions.
* **Repositories** — SQL only. Every statement is parameterized (`$1, $2 …`) and accepts a
  `Queryable` (pool *or* transaction client), so the same function works in both contexts.

---

## Database

| Table      | Key constraints                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------ |
| `users`    | `email` unique (+ unique on `lower(email)`), `role IN ('attendee','organizer')`, non-empty `name`                         |
| `events`   | `total_seats > 0`, `0 ≤ available_seats ≤ total_seats`, `price ≥ 0` (`NUMERIC(10,2)`), `organizer_id → users(id)`          |
| `bookings` | `tickets_booked > 0`, `total_price ≥ 0` (`NUMERIC(10,2)`), `status IN ('confirmed','cancelled')`, FKs `ON DELETE CASCADE` |

`updated_at` is refreshed by a database trigger on every `UPDATE`, in addition to the
explicit `NOW()` writes in the queries.

---

## Endpoints

Base path `/api/v1`. Protected endpoints accept `Authorization: Bearer <token>` **or**
`Authorization: <token>`; missing/invalid/expired tokens → `401`, wrong role → `403`.

| #  | Method  | Path                   | Access                            |
| -- | ------- | ---------------------- | --------------------------------- |
| 1  | `POST`  | `/auth/signup`         | Public                            |
| 2  | `POST`  | `/auth/login`          | Public                            |
| 3  | `POST`  | `/events`              | organizer                         |
| 4  | `GET`   | `/events?search=`      | Public                            |
| 5  | `GET`   | `/events/:id`          | Public                            |
| 6  | `PATCH` | `/events/:id`          | organizer who owns the event      |
| 7  | `DELETE`| `/events/:id`          | organizer who owns the event      |
| 8  | `POST`  | `/bookings`            | any authenticated user            |
| 9  | `GET`   | `/bookings`            | any authenticated user (own only) |
| 10 | `PATCH` | `/bookings/:id/cancel` | owner of the booking              |

### Response envelope

```jsonc
// success
{ "success": true, "message": "…", "data": { } }

// failure
{ "success": false, "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be greater than 0" }] }
```

`errors` is present for validation failures; business-rule failures carry only a clear
`message` (e.g. `"Insufficient available seats for this event"`).

### Status codes

`201` created · `200` read/update/delete · `400` validation, sold out, past event, seats
below sold, delete blocked by confirmed bookings, bad id · `401` auth · `403` role,
ownership, own-event booking · `404` missing resource · `409` duplicate email, already
cancelled · `500` unexpected failure (no stack traces, no SQL details).

### Business rules

* **Seat inventory** — `available_seats` starts at `total_seats`. Booking decrements it,
  cancelling restores it (never above `total_seats`). Both run in a transaction that
  row-locks the event (`SELECT … FOR UPDATE`), so concurrent requests cannot oversell.
* **Seat adjustment** — `PATCH /events/:id` with `total_seats` sets
  `available_seats = total_seats − confirmed tickets sold`; below the sold count → `400`.
  Without `total_seats` in the body, `available_seats` is untouched.
* **Price changes** — only affect future bookings; existing `total_price` values stay.
* **Ownership checks** — the resource is looked up first (`404`), then permission is
  checked (`403`).
* **Deleting an event** — blocked (`400`) while confirmed bookings exist; cancelled
  bookings are removed by the cascade.
* **Timestamps** — returned as ISO-8601 UTC strings; `price` / `total_price` as decimal
  strings (`"1500.00"`), matching `NUMERIC(10,2)`.

---

## Testing with Postman

Import `postman/EventHive.postman_collection.json` (Postman → Import → File). The collection
ships with:

* every endpoint plus a negative-case folder (`400` / `401` / `403` / `404` / `409`),
* test scripts that assert the response contract and capture `organizerToken`,
  `attendeeToken`, `eventId` and `bookingId` into collection variables,
* `baseUrl` pointing at `http://localhost:8000` — change it under the collection's
  **Variables** tab if your server runs elsewhere.

Run the folders in order (or use the Collection Runner): **1. Auth → 2. Events →
3. Bookings → 4. Error cases → 5. Cleanup**. Signup returns `201` the first time and `409`
on a re-run; both are accepted, and login provides the tokens either way.

---

## Example flow

```bash
# 1. register an organizer
curl -s -X POST localhost:8000/api/v1/auth/signup -H 'Content-Type: application/json' \
  -d '{"name":"Sarah Connor","email":"sarah@eventhive.com","password":"securePassword123","role":"organizer"}'

# 2. log in
TOKEN=$(curl -s -X POST localhost:8000/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"sarah@eventhive.com","password":"securePassword123"}' | jq -r .data.token)

# 3. create an event
curl -s -X POST localhost:8000/api/v1/events -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" -d '{
    "title":"TypeScript Advanced Architecture",
    "description":"Deep dive into enterprise TS patterns and modular design.",
    "category":"tech","date":"2027-12-10T10:00:00.000Z","location":"Dhaka Tech Hub",
    "total_seats":50,"price":1500.00}'

# 4. browse / search
Pcurl -s "localhost:8000/api/v1/events?search=typescript"
curl -s localhost:8000/api/v1/events/1
```

