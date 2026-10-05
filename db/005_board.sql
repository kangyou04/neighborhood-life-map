CREATE TABLE IF NOT EXISTS board_posts (
  id uuid PRIMARY KEY,
  kind text NOT NULL CHECK(kind IN ('suggestion','error')),
  title text NOT NULL CHECK(length(title) BETWEEN 3 AND 100),
  content text NOT NULL CHECK(length(content) BETWEEN 10 AND 3000),
  nickname text NOT NULL CHECK(length(nickname) BETWEEN 1 AND 30),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS board_posts_created ON board_posts(created_at DESC,id DESC);
CREATE TABLE IF NOT EXISTS board_rate_limits (
  scope text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  requests integer NOT NULL
);
