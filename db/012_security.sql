-- The browser uses Next.js APIs, never direct Supabase/PostgREST table access.
-- Database owners still migrate/ingest; a separate server login may inherit this role.
CREATE INDEX IF NOT EXISTS board_rate_limits_window_start ON public.board_rate_limits(window_start);
DO $security$
DECLARE table_name text; public_role text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='neighborhood_runtime') THEN
    CREATE ROLE neighborhood_runtime NOLOGIN;
  END IF;
  REVOKE CREATE ON SCHEMA public FROM PUBLIC;
  GRANT USAGE ON SCHEMA public TO neighborhood_runtime;
  FOREACH table_name IN ARRAY ARRAY[
    'regions','facility_sources','facilities','duplicate_candidates','geocoding_jobs',
    'ingestion_runs','source_records','events','event_facility_links','board_posts',
    'board_rate_limits','crime_statistics','administrative_boundaries','data_quality_runs',
    'data_refresh_checks','search_metrics','subway_lines','subway_stations',
    'subway_station_lines','subway_api_cache','subway_api_usage','subway_timetables','subway_metrics'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',table_name);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC',table_name);
    FOREACH public_role IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=public_role) THEN
        EXECUTE format('REVOKE ALL ON public.%I FROM %I',table_name,public_role);
        EXECUTE format('REVOKE CREATE ON SCHEMA public FROM %I',public_role);
      END IF;
    END LOOP;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename=table_name AND policyname='neighborhood_server_only') THEN
      EXECUTE format('CREATE POLICY neighborhood_server_only ON public.%I TO neighborhood_runtime USING (true) WITH CHECK (true)',table_name);
    END IF;
  END LOOP;
END $security$;

GRANT SELECT ON public.regions,public.facility_sources,public.facilities,public.events,public.administrative_boundaries,public.ingestion_runs,
  public.crime_statistics,public.data_refresh_checks,public.data_quality_runs,public.search_metrics,public.subway_lines,
  public.subway_stations,public.subway_station_lines,public.subway_timetables,public.subway_metrics
  TO neighborhood_runtime;
GRANT SELECT,INSERT,UPDATE ON public.board_posts,public.subway_api_cache,public.subway_api_usage,public.search_metrics
  TO neighborhood_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.board_rate_limits TO neighborhood_runtime;
