-- Háčik – úvodná schéma databázy (PostgreSQL 15+)
-- Citlivý obsah (dokumenty, analýzy, správy, stanoviská) je šifrovaný v aplikácii (AES-256-GCM) a ukladá sa ako bytea.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email             text NOT NULL UNIQUE,
  password_hash     text NOT NULL,
  name              text NOT NULL,
  role              text NOT NULL CHECK (role IN ('client','lawyer','admin')),
  session_version   integer NOT NULL DEFAULT 0,
  terms_version     text NOT NULL,
  terms_accepted_at timestamptz NOT NULL DEFAULT now(),
  last_login_at     timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE lawyer_profiles (
  user_id          uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  bar              text NOT NULL DEFAULT 'SAK',
  bar_number       text NOT NULL,
  firm             text,
  city             text,
  phone            text,
  jurisdictions    text[] NOT NULL DEFAULT ARRAY['SK'],
  specializations  text,
  bio              text,
  billing_info     text,
  terms_url        text,
  status           text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','suspended')),
  status_note      text,
  approved_at      timestamptz
);

CREATE TABLE checks (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title            text NOT NULL,
  title_auto       boolean NOT NULL DEFAULT false,
  jurisdiction     text NOT NULL,
  user_role        text NOT NULL,
  situation_enc    bytea,
  source_kind      text NOT NULL CHECK (source_kind IN ('pdf','photos','text')),
  page_count       integer,
  doc_sha256       text NOT NULL,
  doc_size         integer NOT NULL,
  status           text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','processing','done','failed')),
  attempts         integer NOT NULL DEFAULT 0,
  next_attempt_at  timestamptz,
  locked_until     timestamptz,
  error            text,
  report_enc       bytea,
  contract_type    text,
  traffic_light    text CHECK (traffic_light IN ('green','orange','red')),
  lawyer_need      text,
  risk_summary     jsonb,
  model            text,
  input_tokens     integer,
  output_tokens    integer,
  created_at       timestamptz NOT NULL DEFAULT now(),
  completed_at     timestamptz,
  document_deleted_at timestamptz
);
CREATE INDEX checks_user_idx ON checks (user_id, created_at DESC);
CREATE INDEX checks_created_idx ON checks (created_at);
CREATE INDEX checks_status_idx ON checks (status) WHERE status IN ('queued','processing');

CREATE TABLE documents (
  check_id    uuid PRIMARY KEY REFERENCES checks(id) ON DELETE CASCADE,
  mime        text NOT NULL,
  file_name   text,
  data_enc    bytea NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE review_requests (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  check_id           uuid NOT NULL UNIQUE REFERENCES checks(id) ON DELETE CASCADE,
  client_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note               text,
  deadline           date,
  status             text NOT NULL DEFAULT 'open'
                     CHECK (status IN ('open','awaiting_payment','in_progress','delivered','cancelled')),
  accepted_quote_id  uuid,
  lawyer_id          uuid REFERENCES users(id),
  platform_fee_cents integer NOT NULL,
  stripe_session_id  text,
  stripe_payment_intent text,
  paid_at            timestamptz,
  refunded_at        timestamptz,
  assigned_at        timestamptz,
  delivered_at       timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX review_requests_status_idx ON review_requests (status, created_at DESC);
CREATE INDEX review_requests_lawyer_idx ON review_requests (lawyer_id);

CREATE TABLE quotes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id    uuid NOT NULL REFERENCES review_requests(id) ON DELETE CASCADE,
  lawyer_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  price_cents   integer NOT NULL CHECK (price_cents > 0),
  delivery_days integer NOT NULL CHECK (delivery_days BETWEEN 1 AND 60),
  message       text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (request_id, lawyer_id)
);

CREATE TABLE messages (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id  uuid NOT NULL REFERENCES review_requests(id) ON DELETE CASCADE,
  sender_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body_enc    bytea NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_request_idx ON messages (request_id, created_at);

CREATE TABLE opinions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id  uuid NOT NULL UNIQUE REFERENCES review_requests(id) ON DELETE CASCADE,
  lawyer_id   uuid NOT NULL REFERENCES users(id),
  verdict     text NOT NULL CHECK (verdict IN ('suitable','suitable_with_changes','not_recommended')),
  body_enc    bytea NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE certificates (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code           text NOT NULL UNIQUE,
  request_id     uuid NOT NULL UNIQUE REFERENCES review_requests(id) ON DELETE CASCADE,
  lawyer_id      uuid NOT NULL REFERENCES users(id),
  verdict        text NOT NULL,
  contract_title text NOT NULL,
  doc_sha256     text NOT NULL,
  issued_at      timestamptz NOT NULL DEFAULT now(),
  revoked_at     timestamptz,
  revoke_reason  text
);

CREATE TABLE notifications (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  body        text,
  link        text,
  read_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE password_resets (
  token_hash  text PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz
);

CREATE TABLE rate_limits (
  key           text NOT NULL,
  window_start  timestamptz NOT NULL,
  count         integer NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);

CREATE TABLE audit_log (
  id          bigserial PRIMARY KEY,
  actor_id    uuid,
  action      text NOT NULL,
  target      text,
  meta        jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_created_idx ON audit_log (created_at DESC);
