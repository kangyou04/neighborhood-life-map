ALTER TABLE board_posts ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE board_posts ADD COLUMN IF NOT EXISTS updated_at timestamptz;
