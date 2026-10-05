ALTER TABLE facilities ADD COLUMN IF NOT EXISTS coordinate_source text NOT NULL DEFAULT 'UNKNOWN' CHECK (coordinate_source IN ('OFFICIAL','GEOCODED','TRANSFORMED','MANUAL','UNKNOWN'));
ALTER TABLE facilities ADD COLUMN IF NOT EXISTS coordinate_quality text NOT NULL DEFAULT 'UNKNOWN' CHECK (coordinate_quality IN ('VERIFIED','NORMAL','SUSPECT','INVALID','UNKNOWN'));
CREATE TABLE IF NOT EXISTS administrative_boundaries (
 code text PRIMARY KEY, name text NOT NULL, level text NOT NULL CHECK(level IN ('district','dong')),
 boundary geometry(MultiPolygon,4326) NOT NULL, source_url text NOT NULL, reference_date date, retrieved_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS administrative_boundaries_geometry_idx ON administrative_boundaries USING gist(boundary);
CREATE TABLE IF NOT EXISTS data_quality_runs (
 id uuid PRIMARY KEY, source_id text REFERENCES facility_sources(id), checked_at timestamptz NOT NULL DEFAULT now(), report jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS data_quality_runs_source_time_idx ON data_quality_runs(source_id,checked_at DESC);
-- This is provenance classification, not independent coordinate verification.
UPDATE facilities SET coordinate_source=CASE WHEN attributes->>'좌표처리' LIKE '%5186%' THEN 'TRANSFORMED' WHEN coordinate_status='provided' THEN 'OFFICIAL' WHEN coordinate_status='geocoded' THEN 'GEOCODED' ELSE 'UNKNOWN' END,
 coordinate_quality=CASE WHEN coordinate_status='failed' THEN 'INVALID' WHEN source_id='snow' THEN 'UNKNOWN' WHEN location IS NOT NULL THEN 'NORMAL' ELSE 'UNKNOWN' END
WHERE coordinate_source='UNKNOWN' AND coordinate_quality='UNKNOWN';
