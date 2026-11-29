
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ── users ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       TEXT        NOT NULL CHECK (length(btrim(name)) > 0),
    email      TEXT        NOT NULL UNIQUE CHECK (length(btrim(email)) > 0),
    password   TEXT        NOT NULL,
    role       TEXT        NOT NULL DEFAULT 'attendee'
                           CHECK (role IN ('attendee', 'organizer')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_key ON users (lower(email));

-- ── events ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS events (
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title           TEXT          NOT NULL CHECK (length(btrim(title)) > 0),
    description     TEXT          NOT NULL CHECK (length(btrim(description)) > 0),
    category        TEXT          NOT NULL CHECK (length(btrim(category)) > 0),
    date            TIMESTAMPTZ   NOT NULL,
    location        TEXT          NOT NULL CHECK (length(btrim(location)) > 0),
    total_seats     INTEGER       NOT NULL CHECK (total_seats > 0),
    available_seats INTEGER       NOT NULL
                                  CHECK (available_seats >= 0 AND available_seats <= total_seats),
    price           NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    organizer_id    INTEGER       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS events_created_at_idx ON events (created_at DESC);
CREATE INDEX IF NOT EXISTS events_organizer_id_idx ON events (organizer_id);


CREATE TABLE IF NOT EXISTS bookings (
    id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_id       INTEGER        NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    attendee_id    INTEGER        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    tickets_booked INTEGER        NOT NULL CHECK (tickets_booked > 0),
    total_price    NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
    status         TEXT           NOT NULL DEFAULT 'confirmed'
                                  CHECK (status IN ('confirmed', 'cancelled')),
    created_at     TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS bookings_attendee_id_idx ON bookings (attendee_id);
CREATE INDEX IF NOT EXISTS bookings_event_id_status_idx ON bookings (event_id, status);

-- ── updated_at triggers ──────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS events_set_updated_at ON events;
CREATE TRIGGER events_set_updated_at
    BEFORE UPDATE ON events
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS bookings_set_updated_at ON bookings;
CREATE TRIGGER bookings_set_updated_at
    BEFORE UPDATE ON bookings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
