ALTER TABLE public.partners
  ADD COLUMN IF NOT EXISTS section text NOT NULL DEFAULT 'poultry';

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS section text NOT NULL DEFAULT 'poultry',
  ADD COLUMN IF NOT EXISTS code text,
  ADD COLUMN IF NOT EXISTS quantity numeric(12,2),
  ADD COLUMN IF NOT EXISTS unit_price numeric(12,2),
  ADD COLUMN IF NOT EXISTS operation_type text NOT NULL DEFAULT 'sale';

ALTER TABLE public.business_settings
  ADD COLUMN IF NOT EXISTS section text NOT NULL DEFAULT 'poultry';

UPDATE public.transactions AS t
SET operation_type = CASE
  WHEN t.credit > 0 AND t.debit = 0 THEN 'payment'
  WHEN t.debit > 0 AND EXISTS (
    SELECT 1 FROM public.partners AS p
    WHERE p.id = t.partner_id AND p.type = 'supplier'
  ) THEN 'purchase'
  ELSE 'sale'
END;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'partners_section_check' AND conrelid = 'public.partners'::regclass) THEN
    ALTER TABLE public.partners ADD CONSTRAINT partners_section_check CHECK (section IN ('poultry', 'meds'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'transactions_section_check' AND conrelid = 'public.transactions'::regclass) THEN
    ALTER TABLE public.transactions ADD CONSTRAINT transactions_section_check CHECK (section IN ('poultry', 'meds'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'business_settings_section_check' AND conrelid = 'public.business_settings'::regclass) THEN
    ALTER TABLE public.business_settings ADD CONSTRAINT business_settings_section_check CHECK (section IN ('poultry', 'meds'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'transactions_operation_type_check' AND conrelid = 'public.transactions'::regclass) THEN
    ALTER TABLE public.transactions ADD CONSTRAINT transactions_operation_type_check CHECK (operation_type IN ('sale', 'purchase', 'payment', 'return'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS partners_section_type_name_idx ON public.partners (section, type, name);
CREATE INDEX IF NOT EXISTS transactions_section_partner_date_idx ON public.transactions (section, partner_id, date, created_at);
CREATE INDEX IF NOT EXISTS business_settings_section_idx ON public.business_settings (section);

INSERT INTO public.business_settings (section, business_name, business_subtitle, business_name_en, business_subtitle_en, products)
SELECT
  'meds',
  'المتوكل على الله للأدوية البيطرية',
  'الأدوية والتحصينات ومستلزمات المزارع',
  'Al-Mutawakel Veterinary Supplies',
  'Veterinary Medicines & Farm Supplies',
  '["أدوية", "تحصينات", "مطهرات", "فيتامينات", "مستلزمات", "أخرى"]'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM public.business_settings WHERE section = 'meds'
);