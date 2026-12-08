CREATE TABLE users (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 1 AND 120),
  email text NOT NULL UNIQUE CHECK (char_length(email) BETWEEN 3 AND 255 AND position('@' IN email) > 1),
  password_hash text NOT NULL CHECK (char_length(password_hash) >= 1),
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE links (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  original_url text NOT NULL CHECK (original_url ~ '^https?://'),
  short_code text NOT NULL UNIQUE CHECK (short_code ~ '^[A-Za-z0-9_-]{3,32}$'),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  status text NOT NULL DEFAULT 'activo' CHECK (status IN ('activo', 'pausado', 'expirado')),
  clicks_count integer NOT NULL DEFAULT 0 CHECK (clicks_count >= 0),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at IS NULL OR expires_at > created_at)
);

CREATE TABLE tags (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name text NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 1 AND 50),
  color text NOT NULL DEFAULT '#2563eb' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE link_tags (
  link_id integer NOT NULL REFERENCES links (id) ON DELETE CASCADE,
  tag_id integer NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (link_id, tag_id)
);

CREATE TABLE clicks (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  link_id integer NOT NULL REFERENCES links (id) ON DELETE CASCADE,
  referrer text,
  user_agent text,
  device_type text NOT NULL DEFAULT 'desktop' CHECK (device_type IN ('desktop', 'mobile', 'tablet', 'bot')),
  clicked_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_links_short_code ON links (short_code);
CREATE INDEX idx_links_user_id ON links (user_id);
CREATE INDEX idx_clicks_link_id ON clicks (link_id);
CREATE INDEX idx_link_tags_tag_id ON link_tags (tag_id);
