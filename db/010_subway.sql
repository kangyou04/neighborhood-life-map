CREATE TABLE IF NOT EXISTS subway_lines (
 id text PRIMARY KEY,name_ko text NOT NULL,name_en text,realtime_line_id text,source_url text NOT NULL,last_synced_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS subway_stations (
 id text PRIMARY KEY,official_station_id text NOT NULL UNIQUE,facility_id uuid UNIQUE REFERENCES facilities(id),name_ko text NOT NULL,name_en text,name_ja text,name_zh text,
 api_station_name text,latitude double precision,longitude double precision,
 location geography(Point,4326) GENERATED ALWAYS AS(CASE WHEN latitude IS NOT NULL AND longitude IS NOT NULL THEN ST_SetSRID(ST_MakePoint(longitude,latitude),4326)::geography ELSE NULL END) STORED,
 address text,aliases text[] NOT NULL DEFAULT '{}',source_name text NOT NULL,source_url text NOT NULL,source_reference_date date,last_synced_at timestamptz NOT NULL DEFAULT now(),
 CHECK((latitude IS NULL AND longitude IS NULL) OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))
);
CREATE INDEX IF NOT EXISTS subway_stations_location_idx ON subway_stations USING gist(location);
CREATE INDEX IF NOT EXISTS subway_stations_name_idx ON subway_stations(name_ko,name_en);
CREATE TABLE IF NOT EXISTS subway_station_lines (
 station_id text REFERENCES subway_stations(id),line_id text REFERENCES subway_lines(id),realtime_station_id text,external_code text,PRIMARY KEY(station_id,line_id)
);
CREATE TABLE IF NOT EXISTS subway_api_cache (
 key text PRIMARY KEY,payload jsonb,fetched_at timestamptz,expires_at timestamptz,refreshing_until timestamptz,last_error text,last_success_at timestamptz,
 hits bigint NOT NULL DEFAULT 0,misses bigint NOT NULL DEFAULT 0,errors bigint NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS subway_api_usage(day date PRIMARY KEY,calls integer NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS subway_timetables (
 station_id text REFERENCES subway_stations(id),line_id text REFERENCES subway_lines(id),day_type text CHECK(day_type IN ('WEEKDAY','SATURDAY','HOLIDAY')),direction text NOT NULL,
 first_train text,last_train text,source_url text NOT NULL,source_reference_date date,PRIMARY KEY(station_id,line_id,day_type,direction)
);
CREATE TABLE IF NOT EXISTS subway_metrics(day date NOT NULL DEFAULT current_date,event text NOT NULL,language text NOT NULL,station_id text REFERENCES subway_stations(id),requests integer NOT NULL DEFAULT 1,PRIMARY KEY(day,event,language,station_id));
ALTER TABLE subway_lines ADD COLUMN IF NOT EXISTS api_line_name text;
UPDATE facility_sources SET expected_coverage='SEOUL_PARTIAL',sync_frequency='MONTHLY' WHERE id='seoul-subway';
