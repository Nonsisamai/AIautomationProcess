-- Zmluvník – databázová schéma (PostgreSQL)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  name          text NOT NULL,
  role          text NOT NULL CHECK (role IN ('client','lawyer','admin')),
  terms_accepted_at timestamptz NOT NULL DEFAULT now(),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lawyer_profiles (
  user_id       uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  sak_number    text NOT NULL,
  bar           text NOT NULL DEFAULT 'SAK',
  firm          text,
  jurisdictions text[] NOT NULL DEFAULT ARRAY['SK'],
  bio           text,
  status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  approved_at   timestamptz
);

CREATE TABLE IF NOT EXISTS checks (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         text NOT NULL,
  jurisdiction  text NOT NULL,
  user_role     text NOT NULL,
  situation     text,
  source_kind   text NOT NULL CHECK (source_kind IN ('pdf','image','text')),
  file_name     text,
  file_mime     text,
  file_data     bytea,
  text_content  text,
  doc_sha256    text NOT NULL,
  report        jsonb,
  traffic_light text,
  lawyer_need   text,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS checks_user_idx ON checks(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS review_requests (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  check_id          uuid NOT NULL UNIQUE REFERENCES checks(id) ON DELETE CASCADE,
  client_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note              text,
  status            text NOT NULL DEFAULT 'open'
                    CHECK (status IN ('open','awaiting_payment','in_progress','delivered','cancelled')),
  accepted_quote_id uuid,
  lawyer_id         uuid REFERENCES users(id),
  platform_fee_cents integer NOT NULL,
  stripe_session_id text,
  paid_at           timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quotes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id    uuid NOT NULL REFERENCES review_requests(id) ON DELETE CASCADE,
  lawyer_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  price_cents   integer NOT NULL CHECK (price_cents > 0),
  delivery_days integer NOT NULL CHECK (delivery_days > 0),
  message       text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (request_id, lawyer_id)
);

CREATE TABLE IF NOT EXISTS opinions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id  uuid NOT NULL UNIQUE REFERENCES review_requests(id) ON DELETE CASCADE,
  lawyer_id   uuid NOT NULL REFERENCES users(id),
  verdict     text NOT NULL CHECK (verdict IN ('suitable','suitable_with_changes','not_recommended')),
  body        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS certificates (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code        text NOT NULL UNIQUE,
  request_id  uuid NOT NULL UNIQUE REFERENCES review_requests(id) ON DELETE CASCADE,
  lawyer_id   uuid NOT NULL REFERENCES users(id),
  verdict     text NOT NULL,
  contract_title text NOT NULL,
  doc_sha256  text NOT NULL,
  issued_at   timestamptz NOT NULL DEFAULT now(),
  revoked_at  timestamptz
);
