-- ==============================================================================
-- Cinorium Smart Digital Invitations — Phase 2 Migration
-- Adds inquiry market/currency/snapshot/discount fields and configurable
-- package + market pricing tables.
--
-- Does NOT modify Phase 1 migration file or Cinorium Signals tables.
-- Strict RLS: zero permissive USING (true) policies.
-- Apply manually in Supabase SQL Editor after reviewing.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Extend shadi_inquiries for international markets & owner-controlled pricing
-- ------------------------------------------------------------------------------
ALTER TABLE public.shadi_inquiries
  ADD COLUMN IF NOT EXISTS market_code TEXT NOT NULL DEFAULT 'PK',
  ADD COLUMN IF NOT EXISTS preferred_currency TEXT NOT NULL DEFAULT 'PKR',
  ADD COLUMN IF NOT EXISTS quoted_amount NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS discount_note TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'shadi_inquiries_quoted_amount_check'
  ) THEN
    ALTER TABLE public.shadi_inquiries
      ADD CONSTRAINT shadi_inquiries_quoted_amount_check
      CHECK (quoted_amount IS NULL OR quoted_amount >= 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_shadi_inquiries_whatsapp
  ON public.shadi_inquiries (whatsapp_number);

CREATE INDEX IF NOT EXISTS idx_shadi_inquiries_market_code
  ON public.shadi_inquiries (market_code);

CREATE INDEX IF NOT EXISTS idx_shadi_inquiries_package_tier
  ON public.shadi_inquiries (package_tier);

-- ------------------------------------------------------------------------------
-- 2. shadi_packages (Package definitions & feature limits, independent of price)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shadi_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_key TEXT NOT NULL UNIQUE
    CHECK (package_key ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(package_key) BETWEEN 2 AND 40),
  name TEXT NOT NULL
    CHECK (char_length(trim(name)) > 0),
  description TEXT,
  max_events INTEGER NOT NULL DEFAULT 1
    CHECK (max_events >= 1 AND max_events <= 50),
  allowed_themes JSONB NOT NULL DEFAULT '[]'::jsonb,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_shadi_packages_updated_at ON public.shadi_packages;
CREATE TRIGGER trg_shadi_packages_updated_at
  BEFORE UPDATE ON public.shadi_packages
  FOR EACH ROW
  EXECUTE FUNCTION public.shadi_set_updated_at();

-- ------------------------------------------------------------------------------
-- 3. shadi_markets (Markets & currencies — independently enabled/disabled)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shadi_markets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_code TEXT NOT NULL UNIQUE
    CHECK (market_code ~ '^[A-Z]{2,5}$'),
  name TEXT NOT NULL
    CHECK (char_length(trim(name)) > 0),
  currency TEXT NOT NULL
    CHECK (currency ~ '^[A-Z]{3}$'),
  default_timezone TEXT NOT NULL DEFAULT 'Asia/Karachi'
    CHECK (char_length(trim(default_timezone)) > 0),
  extra_event_price NUMERIC(12, 2)
    CHECK (extra_event_price IS NULL OR extra_event_price >= 0),
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_shadi_markets_updated_at ON public.shadi_markets;
CREATE TRIGGER trg_shadi_markets_updated_at
  BEFORE UPDATE ON public.shadi_markets
  FOR EACH ROW
  EXECUTE FUNCTION public.shadi_set_updated_at();

-- ------------------------------------------------------------------------------
-- 4. shadi_market_prices (Explicit per-market package prices; NULL = unapproved)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shadi_market_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL
    REFERENCES public.shadi_markets(id) ON DELETE CASCADE,
  package_id UUID NOT NULL
    REFERENCES public.shadi_packages(id) ON DELETE CASCADE,
  price_amount NUMERIC(12, 2)
    CHECK (price_amount IS NULL OR price_amount >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (market_id, package_id)
);

CREATE INDEX IF NOT EXISTS idx_shadi_market_prices_market
  ON public.shadi_market_prices (market_id);

CREATE INDEX IF NOT EXISTS idx_shadi_market_prices_package
  ON public.shadi_market_prices (package_id);

DROP TRIGGER IF EXISTS trg_shadi_market_prices_updated_at ON public.shadi_market_prices;
CREATE TRIGGER trg_shadi_market_prices_updated_at
  BEFORE UPDATE ON public.shadi_market_prices
  FOR EACH ROW
  EXECUTE FUNCTION public.shadi_set_updated_at();

-- ------------------------------------------------------------------------------
-- Row Level Security (Strict — Admin-only in Phase 2)
-- ------------------------------------------------------------------------------
ALTER TABLE public.shadi_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shadi_markets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shadi_market_prices ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.shadi_packages FORCE ROW LEVEL SECURITY;
ALTER TABLE public.shadi_markets FORCE ROW LEVEL SECURITY;
ALTER TABLE public.shadi_market_prices FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.shadi_packages FROM anon, authenticated;
REVOKE ALL ON TABLE public.shadi_markets FROM anon, authenticated;
REVOKE ALL ON TABLE public.shadi_market_prices FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shadi_packages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shadi_markets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shadi_market_prices TO authenticated;

DROP POLICY IF EXISTS "shadi_packages_admin_all" ON public.shadi_packages;
CREATE POLICY "shadi_packages_admin_all"
  ON public.shadi_packages
  FOR ALL
  TO authenticated
  USING (public.is_shadi_admin())
  WITH CHECK (public.is_shadi_admin());

DROP POLICY IF EXISTS "shadi_markets_admin_all" ON public.shadi_markets;
CREATE POLICY "shadi_markets_admin_all"
  ON public.shadi_markets
  FOR ALL
  TO authenticated
  USING (public.is_shadi_admin())
  WITH CHECK (public.is_shadi_admin());

DROP POLICY IF EXISTS "shadi_market_prices_admin_all" ON public.shadi_market_prices;
CREATE POLICY "shadi_market_prices_admin_all"
  ON public.shadi_market_prices
  FOR ALL
  TO authenticated
  USING (public.is_shadi_admin())
  WITH CHECK (public.is_shadi_admin());

-- ------------------------------------------------------------------------------
-- Initial Seed Data (Idempotent — Pakistan defaults agreed; international NULL)
-- ------------------------------------------------------------------------------
INSERT INTO public.shadi_packages (package_key, name, description, max_events, allowed_themes, features, is_active, sort_order)
VALUES
  (
    'essential',
    'Essential',
    'One fixed Cinorium signature Green theme with one event.',
    1,
    '["signature-green"]'::jsonb,
    '["One fixed Cinorium signature Green theme","One event","Countdown","Maps","Calendar","WhatsApp RSVP","QR code"]'::jsonb,
    TRUE,
    1
  ),
  (
    'classic',
    'Classic',
    'Choice of three themes and up to three events.',
    3,
    '["royal-gold","minimal","floral"]'::jsonb,
    '["Three available themes: Royal Gold, Minimal and Floral","Up to three events","Event-specific Maps and calendar","Multi-event WhatsApp RSVP"]'::jsonb,
    TRUE,
    2
  ),
  (
    'signature',
    'Signature',
    'Custom styling, premium personalization, and up to five events.',
    5,
    '["custom"]'::jsonb,
    '["Custom colors and typography","Premium personalization","Up to five events, subject to owner configuration","Optional reference image","Priority setup"]'::jsonb,
    TRUE,
    3
  )
ON CONFLICT (package_key) DO NOTHING;

INSERT INTO public.shadi_markets (market_code, name, currency, default_timezone, extra_event_price, is_enabled, sort_order)
VALUES
  ('PK', 'Pakistan', 'PKR', 'Asia/Karachi', 300.00, TRUE, 1),
  ('US', 'United States', 'USD', 'America/New_York', NULL, FALSE, 2),
  ('GB', 'United Kingdom', 'GBP', 'Europe/London', NULL, FALSE, 3),
  ('SG', 'Singapore', 'SGD', 'Asia/Singapore', NULL, FALSE, 4)
ON CONFLICT (market_code) DO NOTHING;

-- Agreed Pakistan prices (PKR)
INSERT INTO public.shadi_market_prices (market_id, package_id, price_amount, is_active)
SELECT m.id, p.id,
  CASE p.package_key
    WHEN 'essential' THEN 999.00
    WHEN 'classic' THEN 1499.00
    WHEN 'signature' THEN 2499.00
  END,
  TRUE
FROM public.shadi_markets m
CROSS JOIN public.shadi_packages p
WHERE m.market_code = 'PK'
  AND p.package_key IN ('essential', 'classic', 'signature')
ON CONFLICT (market_id, package_id) DO NOTHING;

-- International markets seeded with NULL price_amount (unapproved — owner configures manually)
INSERT INTO public.shadi_market_prices (market_id, package_id, price_amount, is_active)
SELECT m.id, p.id, NULL, FALSE
FROM public.shadi_markets m
CROSS JOIN public.shadi_packages p
WHERE m.market_code IN ('US', 'GB', 'SG')
  AND p.package_key IN ('essential', 'classic', 'signature')
ON CONFLICT (market_id, package_id) DO NOTHING;
