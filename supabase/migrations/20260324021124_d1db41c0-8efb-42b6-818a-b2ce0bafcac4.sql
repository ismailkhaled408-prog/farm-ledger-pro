-- Add deterministic minute bucket for deduplication
ALTER TABLE public.visitors
ADD COLUMN IF NOT EXISTS visit_bucket text;

-- Backfill bucket for existing rows
UPDATE public.visitors
SET visit_bucket = to_char(visited_at AT TIME ZONE 'UTC', 'YYYYMMDDHH24MI')
WHERE visit_bucket IS NULL;

-- Ensure column is always present for future inserts
ALTER TABLE public.visitors
ALTER COLUMN visit_bucket SET NOT NULL;

ALTER TABLE public.visitors
ALTER COLUMN visit_bucket SET DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYYMMDDHH24MI');

-- Remove duplicates (same ip + device + page within same minute bucket)
WITH ranked AS (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY
        COALESCE(ip_address, ''),
        COALESCE(user_agent, ''),
        COALESCE(page, '/'),
        visit_bucket
      ORDER BY visited_at ASC, id ASC
    ) AS rn
  FROM public.visitors
)
DELETE FROM public.visitors v
USING ranked r
WHERE v.id = r.id
  AND r.rn > 1;

-- Hard guard against future duplicates
CREATE UNIQUE INDEX IF NOT EXISTS visitors_dedupe_bucket_idx
ON public.visitors (
  COALESCE(ip_address, ''),
  COALESCE(user_agent, ''),
  COALESCE(page, '/'),
  visit_bucket
);