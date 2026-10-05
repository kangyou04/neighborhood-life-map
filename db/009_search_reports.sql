CREATE TABLE IF NOT EXISTS search_metrics (
 day date NOT NULL DEFAULT current_date,intent text NOT NULL,language text NOT NULL,result_band text NOT NULL CHECK(result_band IN ('zero','1-10','11-100','100+')),
 requests integer NOT NULL DEFAULT 1,PRIMARY KEY(day,intent,language,result_band)
);
ALTER TABLE board_posts ADD COLUMN IF NOT EXISTS facility_id uuid REFERENCES facilities(id);
ALTER TABLE board_posts ADD COLUMN IF NOT EXISTS error_type text CHECK(error_type IN ('location','phone','hours','closed','other'));
