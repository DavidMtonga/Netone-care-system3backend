-- NetOne Care — Complete Schema
-- Run this in NeonDB SQL Editor or via: npm run db:migrate

-- USERS
CREATE TABLE IF NOT EXISTS users (
  id                   SERIAL PRIMARY KEY,
  first_name           VARCHAR(100) NOT NULL,
  last_name            VARCHAR(100) NOT NULL DEFAULT '',
  email                VARCHAR(255) NOT NULL UNIQUE,
  phone                VARCHAR(30),
  password_hash        TEXT         NOT NULL DEFAULT '',
  role                 VARCHAR(20)  NOT NULL DEFAULT 'client'
                       CHECK (role IN ('client','sales','engineer','admin','superadmin')),
  status               VARCHAR(30)  NOT NULL DEFAULT 'active'
                       CHECK (status IN ('active','inactive','pending_verification')),
  otp_code             VARCHAR(10),
  otp_expires          TIMESTAMPTZ,
  reset_token          TEXT,
  reset_token_expires  TIMESTAMPTZ,
  created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role  ON users(role);

-- ASSETS
CREATE TABLE IF NOT EXISTS assets (
  id               SERIAL PRIMARY KEY,
  serial_number    VARCHAR(100) NOT NULL UNIQUE,
  device_type      VARCHAR(50)  NOT NULL CHECK (device_type IN ('Laptop','Tablet','Phone','Accessory')),
  device_model     VARCHAR(150) NOT NULL,
  client_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,
  purchase_date    DATE,
  warranty_expiry  DATE,
  status           VARCHAR(20)  NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired')),
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_assets_serial    ON assets(serial_number);
CREATE INDEX IF NOT EXISTS idx_assets_client_id ON assets(client_id);

-- TICKETS
CREATE TABLE IF NOT EXISTS tickets (
  id               SERIAL PRIMARY KEY,
  ticket_id        VARCHAR(20)  NOT NULL UNIQUE,
  client_id        INTEGER REFERENCES users(id) ON DELETE CASCADE,
  engineer_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
  sales_id         INTEGER REFERENCES users(id) ON DELETE SET NULL,
  device_type      VARCHAR(50)  NOT NULL,
  device_model     VARCHAR(150) NOT NULL,
  serial_number    VARCHAR(100) NOT NULL,
  category         VARCHAR(100) NOT NULL,
  description      TEXT         NOT NULL,
  status           VARCHAR(30)  NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','inprogress','awaiting','ready','closed')),
  warranty_status  VARCHAR(20)  NOT NULL DEFAULT 'unknown'
                   CHECK (warranty_status IN ('active','expired','unknown')),
  source           VARCHAR(20)  NOT NULL DEFAULT 'web'
                   CHECK (source IN ('web','walk-in','phone')),
  charge_note      TEXT,
  sales_note       TEXT,
  resolution       TEXT,
  rating           SMALLINT     CHECK (rating BETWEEN 1 AND 5),
  rating_comment   TEXT,
  attachments      JSONB        DEFAULT '[]',
  verified_at      TIMESTAMPTZ,
  closed_at        TIMESTAMPTZ,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tickets_client_id   ON tickets(client_id);
CREATE INDEX IF NOT EXISTS idx_tickets_engineer_id ON tickets(engineer_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status      ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at  ON tickets(created_at DESC);

-- TICKET REPLIES
CREATE TABLE IF NOT EXISTS ticket_replies (
  id          SERIAL PRIMARY KEY,
  ticket_id   INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  user_id     INTEGER NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
  message     TEXT    NOT NULL,
  is_internal BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_replies_ticket_id ON ticket_replies(ticket_id);

-- NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ticket_id  INTEGER REFERENCES tickets(id) ON DELETE CASCADE,
  title      VARCHAR(200) NOT NULL,
  message    TEXT         NOT NULL,
  type       VARCHAR(50)  NOT NULL DEFAULT 'system',
  is_read    BOOLEAN      NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notif_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notif_is_read ON notifications(is_read);

-- ANNOUNCEMENTS
CREATE TABLE IF NOT EXISTS announcements (
  id           SERIAL PRIMARY KEY,
  tag          VARCHAR(100) NOT NULL,
  title        VARCHAR(300) NOT NULL,
  body         TEXT         NOT NULL,
  author_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  publish_date DATE         NOT NULL DEFAULT CURRENT_DATE,
  is_archived  BOOLEAN      NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- KNOWLEDGE BASE
CREATE TABLE IF NOT EXISTS knowledge_base (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(300) NOT NULL,
  device_type VARCHAR(50)  NOT NULL,
  category    VARCHAR(100) NOT NULL,
  steps       JSONB        NOT NULL DEFAULT '[]',
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
