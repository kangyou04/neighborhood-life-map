ALTER TABLE facilities ADD COLUMN IF NOT EXISTS fee_status text NOT NULL DEFAULT 'UNKNOWN' CHECK(fee_status IN ('FREE','PAID','PARTIALLY_FREE','UNKNOWN'));
ALTER TABLE facilities ADD COLUMN IF NOT EXISTS attributes jsonb NOT NULL DEFAULT '{}';
-- Immutable history prevents duplicate source IDs or updates from erasing original records.
CREATE TABLE IF NOT EXISTS source_records (
  source_id text NOT NULL REFERENCES facility_sources(id), raw_hash text NOT NULL,
  raw_data jsonb NOT NULL, first_seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(source_id,raw_hash)
);
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY,source_id text NOT NULL REFERENCES facility_sources(id),source_record_id text NOT NULL,
  event_type text NOT NULL CHECK(event_type='EXHIBITION'), title text NOT NULL,slug text NOT NULL,
  facility_id uuid REFERENCES facilities(id),region_id text REFERENCES regions(id),venue_name text,description text,
  start_date date,end_date date,start_time text,end_time text,
  is_free boolean,fee_status text NOT NULL CHECK(fee_status IN ('FREE','PAID','PARTIALLY_FREE','UNKNOWN')),fee_text text,
  reservation_required boolean,road_address text,jibun_address text,latitude double precision,longitude double precision,
  location geography(Point,4326) GENERATED ALWAYS AS (
    CASE WHEN latitude IS NOT NULL AND longitude IS NOT NULL THEN ST_SetSRID(ST_MakePoint(longitude,latitude),4326)::geography ELSE NULL END
  ) STORED,
  phone text,official_url text,reservation_url text,image_url text,organizer text,
  source_name text NOT NULL,source_url text NOT NULL,source_license text,source_reference_date date,
  last_synced_at timestamptz NOT NULL,raw_data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(source_id,source_record_id),CHECK(start_date IS NULL OR end_date IS NULL OR start_date<=end_date),
  CHECK((latitude IS NULL AND longitude IS NULL) OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))
);
CREATE INDEX IF NOT EXISTS events_location_gist ON events USING gist(location);
CREATE INDEX IF NOT EXISTS events_period_region ON events(start_date,end_date,region_id);
CREATE INDEX IF NOT EXISTS events_facility ON events(facility_id);
