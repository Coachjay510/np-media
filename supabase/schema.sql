-- Next Play Media — complete schema

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Clients (parents, programs, schools) ─────────────────────────────────────
CREATE TABLE clients (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type       text NOT NULL CHECK (type IN ('parent','program','school')),
  name       text NOT NULL,
  email      text UNIQUE NOT NULL,
  phone      text,
  org_name   text,
  notes      text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ── Teams ─────────────────────────────────────────────────────────────────────
CREATE TABLE teams (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id  uuid REFERENCES clients(id) ON DELETE SET NULL,
  name       text NOT NULL,
  sport      text NOT NULL DEFAULT 'basketball',
  age_group  text,
  season     text,
  created_at timestamptz DEFAULT now()
);

-- ── Players ───────────────────────────────────────────────────────────────────
CREATE TABLE players (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id          uuid REFERENCES teams(id) ON DELETE SET NULL,
  parent_client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
  first_name       text NOT NULL,
  last_name        text NOT NULL,
  number           text,
  position         text,
  grad_year        int,
  headshot_url     text,
  notes            text,
  created_at       timestamptz DEFAULT now()
);

-- ── Service packages ──────────────────────────────────────────────────────────
CREATE TABLE packages (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name         text NOT NULL,
  type         text NOT NULL CHECK (type IN (
    'game_photos','game_film','film_review','team_photos',
    'individual_photos','highlight_tape','social_media','branding',
    'season_bundle','custom'
  )),
  description  text,
  deliverables text,
  price        numeric(10,2),
  active       boolean DEFAULT true,
  created_at   timestamptz DEFAULT now()
);

-- ── Events (games, tournaments, photo shoots) ─────────────────────────────────
CREATE TABLE events (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  type        text NOT NULL CHECK (type IN ('game','tournament','practice','photo_shoot','showcase')),
  event_date  date NOT NULL,
  event_time  time,
  location    text,
  notes       text,
  status      text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','covered','cancelled')),
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

-- ── Bookings (client buys a package for an event) ────────────────────────────
CREATE TABLE bookings (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id      uuid REFERENCES clients(id) ON DELETE SET NULL,
  package_id     uuid REFERENCES packages(id) ON DELETE SET NULL,
  event_id       uuid REFERENCES events(id) ON DELETE SET NULL,
  team_id        uuid REFERENCES teams(id) ON DELETE SET NULL,
  status         text NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending','confirmed','in_production','delivered','complete','cancelled'
  )),
  price          numeric(10,2),
  paid           boolean DEFAULT false,
  payment_method text CHECK (payment_method IN ('stripe','venmo','cash','invoice','zelle')),
  notes          text,
  created_at     timestamptz DEFAULT now(),
  updated_at     timestamptz DEFAULT now()
);

-- ── Deliverables (content produced per booking) ───────────────────────────────
CREATE TABLE deliverables (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id   uuid REFERENCES bookings(id) ON DELETE CASCADE,
  type         text NOT NULL CHECK (type IN (
    'photos','raw_film','highlight_reel','film_review',
    'social_clips','team_photos','headshots','branding_kit'
  )),
  status       text NOT NULL DEFAULT 'not_started' CHECK (status IN (
    'not_started','shooting','editing','ready','delivered'
  )),
  file_url     text,
  thumbnail_url text,
  notes        text,
  delivered_at timestamptz,
  created_at   timestamptz DEFAULT now(),
  updated_at   timestamptz DEFAULT now()
);

-- ── Social media posts ────────────────────────────────────────────────────────
CREATE TABLE social_posts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id     uuid REFERENCES clients(id) ON DELETE SET NULL,
  team_id       uuid REFERENCES teams(id) ON DELETE SET NULL,
  player_id     uuid REFERENCES players(id) ON DELETE SET NULL,
  booking_id    uuid REFERENCES bookings(id) ON DELETE SET NULL,
  platform      text NOT NULL CHECK (platform IN ('instagram','tiktok','twitter','youtube','facebook')),
  caption       text,
  media_url     text,
  status        text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','published')),
  scheduled_for timestamptz,
  published_at  timestamptz,
  tags          text[],
  notes         text,
  created_at    timestamptz DEFAULT now(),
  updated_at    timestamptz DEFAULT now()
);

-- ── Admin users ───────────────────────────────────────────────────────────────
CREATE TABLE admin_users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text UNIQUE NOT NULL,
  name          text,
  password_hash text NOT NULL,
  created_at    timestamptz DEFAULT now()
);

-- ── Indexes ───────────────────────────────────────────────────────────────────
CREATE INDEX ON clients(type);
CREATE INDEX ON clients(email);
CREATE INDEX ON teams(client_id);
CREATE INDEX ON players(team_id);
CREATE INDEX ON players(parent_client_id);
CREATE INDEX ON events(event_date);
CREATE INDEX ON events(status);
CREATE INDEX ON bookings(client_id);
CREATE INDEX ON bookings(event_id);
CREATE INDEX ON bookings(status);
CREATE INDEX ON bookings(paid);
CREATE INDEX ON deliverables(booking_id);
CREATE INDEX ON deliverables(status);
CREATE INDEX ON social_posts(client_id);
CREATE INDEX ON social_posts(team_id);
CREATE INDEX ON social_posts(player_id);
CREATE INDEX ON social_posts(status);
CREATE INDEX ON social_posts(platform);
CREATE INDEX ON social_posts(scheduled_for) WHERE status = 'scheduled';

-- ── Seed default packages ─────────────────────────────────────────────────────
INSERT INTO packages (name, type, description, deliverables, price) VALUES
  ('Game Day Photos',     'game_photos',       'Professional game photography coverage', '50–100 edited photos, online gallery, downloadable', 150.00),
  ('Game Film',           'game_film',         'Full game recording, HD quality',         'Raw game film MP4, shared via link', 100.00),
  ('Film Review Package', 'film_review',       'Edited film with coach/player annotations', 'Time-coded film w/ annotations, shareable link', 175.00),
  ('Highlight Tape',      'highlight_tape',    '2–3 min edited highlight reel',           'Edited highlight reel MP4, social-ready version', 250.00),
  ('Team Photos',         'team_photos',       'Team and individual photo session',       'Team photo + individual headshots, edited', 300.00),
  ('Individual Photos',   'individual_photos', 'Individual player photo session',         '10–15 edited individual photos, digital delivery', 125.00),
  ('Social Media Pack',   'social_media',      'Content for your team social channels',  '5–10 short clips + graphics, caption suggestions', 200.00),
  ('Branding Kit',        'branding',          'Team logo, colors, social templates',     'Logo files, social media templates, color guide', 400.00),
  ('Season Bundle',       'season_bundle',     'Full season coverage — best value',       'All games: photos + film. Season recap highlight reel. Social pack.', 1500.00);
