CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS regions (
  id text PRIMARY KEY, slug text NOT NULL UNIQUE, name text NOT NULL,
  sido text NOT NULL, sigungu text, eup_myeon_dong text,
  boundary geometry(MultiPolygon, 4326), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS regions_boundary_gist ON regions USING gist(boundary);

CREATE TABLE IF NOT EXISTS facility_sources (
  id text PRIMARY KEY, name text NOT NULL, provider text NOT NULL, url text NOT NULL,
  license text, adapter text NOT NULL, last_synced_at timestamptz
);

CREATE TABLE IF NOT EXISTS facilities (
  id uuid PRIMARY KEY, source_id text NOT NULL REFERENCES facility_sources(id),
  source_record_id text NOT NULL, name text NOT NULL, slug text NOT NULL,
  category text NOT NULL, subcategory text, region_id text REFERENCES regions(id),
  sido text, sigungu text, eup_myeon_dong text,
  road_address text, jibun_address text, address_detail text,
  latitude double precision, longitude double precision,
  location geography(Point, 4326) GENERATED ALWAYS AS (
    CASE WHEN latitude IS NOT NULL AND longitude IS NOT NULL
    THEN ST_SetSRID(ST_MakePoint(longitude, latitude),4326)::geography ELSE NULL END
  ) STORED,
  coordinate_status text NOT NULL CHECK (coordinate_status IN ('provided','pending','failed','geocoded')),
  phone text, is_free boolean, fee_text text, weekday_hours text, weekend_hours text,
  closed_days text, homepage_url text, reservation_url text, management_agency text,
  source_name text NOT NULL, source_url text NOT NULL, source_license text,
  source_reference_date date, last_synced_at timestamptz NOT NULL,
  raw_data jsonb NOT NULL, normalized_name text NOT NULL, normalized_address text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(source_id, source_record_id),
  CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))
);
CREATE INDEX IF NOT EXISTS facilities_location_gist ON facilities USING gist(location);
CREATE INDEX IF NOT EXISTS facilities_region_category ON facilities(region_id, category);
CREATE INDEX IF NOT EXISTS facilities_dedup ON facilities(category, normalized_name, normalized_address);
CREATE INDEX IF NOT EXISTS facilities_updated ON facilities(updated_at, id);

-- Preserve every source record. Candidate duplicates are reviewed, never automatically merged.
CREATE TABLE IF NOT EXISTS duplicate_candidates (
  facility_id uuid REFERENCES facilities(id), candidate_id uuid REFERENCES facilities(id),
  reason text NOT NULL, status text NOT NULL DEFAULT 'pending',
  PRIMARY KEY(facility_id, candidate_id), CHECK (facility_id <> candidate_id)
);
CREATE TABLE IF NOT EXISTS geocoding_jobs (
  facility_id uuid PRIMARY KEY REFERENCES facilities(id), status text NOT NULL DEFAULT 'pending',
  attempts integer NOT NULL DEFAULT 0, last_error text, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ingestion_runs (
  id uuid PRIMARY KEY, source_id text NOT NULL REFERENCES facility_sources(id),
  started_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz,
  status text NOT NULL CHECK(status IN ('running','success','partial','failed')),
  records_received integer NOT NULL DEFAULT 0, records_inserted integer NOT NULL DEFAULT 0,
  records_updated integer NOT NULL DEFAULT 0, records_skipped integer NOT NULL DEFAULT 0,
  records_failed integer NOT NULL DEFAULT 0, error_summary text
);
CREATE INDEX IF NOT EXISTS ingestion_runs_source ON ingestion_runs(source_id, started_at DESC);
