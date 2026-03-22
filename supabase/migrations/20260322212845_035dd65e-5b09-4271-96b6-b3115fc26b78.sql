
CREATE TABLE public.visitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text,
  user_agent text,
  page text DEFAULT '/',
  visited_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.visitors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert" ON public.visitors FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow public select" ON public.visitors FOR SELECT TO anon USING (true);
