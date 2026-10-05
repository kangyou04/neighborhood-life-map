CREATE TABLE IF NOT EXISTS crime_statistics (
  year integer NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  district text NOT NULL,
  counts jsonb NOT NULL,
  source_url text NOT NULL,
  source_license text NOT NULL,
  original_row jsonb NOT NULL,
  label_latitude double precision,
  label_longitude double precision,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (year,district)
);
