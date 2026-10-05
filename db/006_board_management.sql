ALTER TABLE board_posts ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'received' CHECK(status IN ('received','reviewing','resolved'));
ALTER TABLE board_posts ADD COLUMN IF NOT EXISTS operator_reply text NOT NULL DEFAULT '';
ALTER TABLE board_posts ADD COLUMN IF NOT EXISTS processed_at timestamptz;
ALTER TABLE board_posts ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
CREATE TABLE IF NOT EXISTS data_refresh_checks(source_id text PRIMARY KEY,checked_at timestamptz NOT NULL DEFAULT now(),status text NOT NULL,message text NOT NULL);
