-- ==============================================================================
-- Cinorium Smart Digital Invitations — Phase 4 Migration
-- Adds:
--   1. Unified Discount / Referral Codes system (shadi_discount_codes)
--   2. Atomic Reservation -> Redeemed / Released lifecycle (shadi_discount_redemptions)
--   3. Extra-event allowance & quote snapshot columns on shadi_inquiries / shadi_invitations
--   4. Optional customer_email, separate transactional & marketing consent,
--      final_agreed_amount, decision_at, and 'declined' inquiry status
--   5. Updated Pakistan (PK) list prices: Essential 1,200 | Classic 1,800 | Signature 3,000
--   6. Atomic SECURITY DEFINER RPCs (service_role only) for concurrency safety
--
-- Does NOT modify Phase 1–3 migrations or Cinorium Signals tables.
-- Does NOT create shadi_rsvps or customer accounts.
-- Apply manually in Supabase SQL Editor after Phases 1, 2, and 3.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. shadi_discount_codes (Created BEFORE any foreign keys referencing it)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shadi_discount_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE
    CHECK (code = upper(trim(code)) AND code ~ '^[A-Z0-9_-]{3,40}$'),
  code_type TEXT NOT NULL DEFAULT 'promo'
    CHECK (code_type IN ('promo', 'referral')),
  label TEXT,
  discount_type TEXT NOT NULL
    CHECK (discount_type IN ('percent', 'fixed')),
  discount_value NUMERIC(12, 2) NOT NULL
    CHECK (discount_value > 0 AND (discount_type <> 'percent' OR discount_value <= 100)),
  -- Fixed-amount discounts MUST specify an ISO currency (no automatic FX conversion).
  -- Percentage discounts MUST leave currency NULL and can span multiple markets.
  currency TEXT
    CHECK (
      (discount_type = 'fixed' AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$')
      OR (discount_type = 'percent' AND currency IS NULL)
    ),
  applicable_packages JSONB NOT NULL DEFAULT '[]'::jsonb,
  applicable_markets JSONB NOT NULL DEFAULT '[]'::jsonb,
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ
    CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at),
  usage_limit INTEGER
    CHECK (usage_limit IS NULL OR usage_limit >= 1),
  per_customer_limit INTEGER
    CHECK (per_customer_limit IS NULL OR per_customer_limit >= 1),
  reserved_count INTEGER NOT NULL DEFAULT 0
    CHECK (reserved_count >= 0),
  redeemed_count INTEGER NOT NULL DEFAULT 0
    CHECK (redeemed_count >= 0),
  CHECK (usage_limit IS NULL OR (reserved_count + redeemed_count) <= usage_limit),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shadi_discount_codes_code
  ON public.shadi_discount_codes (code);

CREATE INDEX IF NOT EXISTS idx_shadi_discount_codes_active
  ON public.shadi_discount_codes (is_active, archived_at, expires_at);

DROP TRIGGER IF EXISTS trg_shadi_discount_codes_updated_at ON public.shadi_discount_codes;
CREATE TRIGGER trg_shadi_discount_codes_updated_at
  BEFORE UPDATE ON public.shadi_discount_codes
  FOR EACH ROW
  EXECUTE FUNCTION public.shadi_set_updated_at();

-- ------------------------------------------------------------------------------
-- 2. Extend shadi_inquiries (consent, email, quote snapshot, extra events, discount)
-- ------------------------------------------------------------------------------
ALTER TABLE public.shadi_inquiries
  ADD COLUMN IF NOT EXISTS customer_email TEXT,
  ADD COLUMN IF NOT EXISTS transactional_consent BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS included_events INTEGER,
  ADD COLUMN IF NOT EXISTS extra_event_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS requested_events INTEGER,
  ADD COLUMN IF NOT EXISTS original_amount NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS final_agreed_amount NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS discount_code TEXT,
  ADD COLUMN IF NOT EXISTS discount_code_id UUID REFERENCES public.shadi_discount_codes(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS decision_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shadi_inquiries_included_events_check') THEN
    ALTER TABLE public.shadi_inquiries
      ADD CONSTRAINT shadi_inquiries_included_events_check
      CHECK (included_events IS NULL OR included_events >= 1);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shadi_inquiries_extra_event_count_check') THEN
    ALTER TABLE public.shadi_inquiries
      ADD CONSTRAINT shadi_inquiries_extra_event_count_check
      CHECK (extra_event_count >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shadi_inquiries_requested_events_check') THEN
    ALTER TABLE public.shadi_inquiries
      ADD CONSTRAINT shadi_inquiries_requested_events_check
      CHECK (requested_events IS NULL OR (requested_events >= 1 AND requested_events <= 50));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shadi_inquiries_original_amount_check') THEN
    ALTER TABLE public.shadi_inquiries
      ADD CONSTRAINT shadi_inquiries_original_amount_check
      CHECK (original_amount IS NULL OR original_amount >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shadi_inquiries_discount_amount_check') THEN
    ALTER TABLE public.shadi_inquiries
      ADD CONSTRAINT shadi_inquiries_discount_amount_check
      CHECK (discount_amount >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shadi_inquiries_final_agreed_amount_check') THEN
    ALTER TABLE public.shadi_inquiries
      ADD CONSTRAINT shadi_inquiries_final_agreed_amount_check
      CHECK (final_agreed_amount IS NULL OR final_agreed_amount >= 0);
  END IF;
END $$;

-- Align inquiry_status CHECK constraint to include 'declined' and 'paid'
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.shadi_inquiries'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%inquiry_status%'
  LOOP
    EXECUTE format('ALTER TABLE public.shadi_inquiries DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE public.shadi_inquiries
  ADD CONSTRAINT shadi_inquiries_inquiry_status_check
  CHECK (
    inquiry_status IN (
      'new',
      'contacted',
      'confirmed',
      'paid',
      'in_progress',
      'live',
      'completed',
      'declined',
      'cancelled'
    )
  );

CREATE INDEX IF NOT EXISTS idx_shadi_inquiries_discount_code_id
  ON public.shadi_inquiries (discount_code_id);

-- ------------------------------------------------------------------------------
-- 3. Extend shadi_invitations (approved event allowance + align theme default)
-- ------------------------------------------------------------------------------
ALTER TABLE public.shadi_invitations
  ADD COLUMN IF NOT EXISTS allowed_events_override INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shadi_invitations_allowed_events_override_check') THEN
    ALTER TABLE public.shadi_invitations
      ADD CONSTRAINT shadi_invitations_allowed_events_override_check
      CHECK (allowed_events_override IS NULL OR (allowed_events_override >= 1 AND allowed_events_override <= 50));
  END IF;
END $$;

ALTER TABLE public.shadi_invitations
  ALTER COLUMN theme_key SET DEFAULT 'signature-green';

-- ------------------------------------------------------------------------------
-- 4. shadi_discount_redemptions (HMAC customer_key; NO raw phone numbers)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shadi_discount_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  discount_code_id UUID NOT NULL
    REFERENCES public.shadi_discount_codes(id) ON DELETE RESTRICT,
  inquiry_id UUID NOT NULL UNIQUE
    REFERENCES public.shadi_inquiries(id) ON DELETE RESTRICT,
  customer_key TEXT NOT NULL
    CHECK (char_length(customer_key) BETWEEN 32 AND 128),
  code_snapshot TEXT NOT NULL,
  market_code TEXT NOT NULL,
  package_key TEXT NOT NULL,
  currency TEXT NOT NULL,
  original_amount NUMERIC(12, 2) NOT NULL CHECK (original_amount >= 0),
  discount_amount NUMERIC(12, 2) NOT NULL CHECK (discount_amount >= 0),
  final_amount NUMERIC(12, 2) NOT NULL CHECK (final_amount >= 0),
  status TEXT NOT NULL DEFAULT 'reserved'
    CHECK (status IN ('reserved', 'redeemed', 'released')),
  reserved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reserved_until TIMESTAMPTZ,
  redeemed_at TIMESTAMPTZ,
  released_at TIMESTAMPTZ,
  release_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shadi_discount_redemptions_code_status
  ON public.shadi_discount_redemptions (discount_code_id, status);

CREATE INDEX IF NOT EXISTS idx_shadi_discount_redemptions_code_customer
  ON public.shadi_discount_redemptions (discount_code_id, customer_key, status);

CREATE INDEX IF NOT EXISTS idx_shadi_discount_redemptions_reserved_until
  ON public.shadi_discount_redemptions (status, reserved_until)
  WHERE status = 'reserved' AND reserved_until IS NOT NULL;

DROP TRIGGER IF EXISTS trg_shadi_discount_redemptions_updated_at ON public.shadi_discount_redemptions;
CREATE TRIGGER trg_shadi_discount_redemptions_updated_at
  BEFORE UPDATE ON public.shadi_discount_redemptions
  FOR EACH ROW
  EXECUTE FUNCTION public.shadi_set_updated_at();

-- ------------------------------------------------------------------------------
-- 5. Update Pakistan (PK) list prices: Essential 1,200 | Classic 1,800 | Signature 3,000
--    GUARDED: Updates ONLY rows still at the original Phase 2 default seed values
--    (999 / 1499 / 2499) so admin-customized prices are never overwritten.
-- ------------------------------------------------------------------------------
UPDATE public.shadi_market_prices mp
SET price_amount = CASE p.package_key
      WHEN 'essential' THEN 1200.00
      WHEN 'classic' THEN 1800.00
      WHEN 'signature' THEN 3000.00
    END,
    is_active = TRUE
FROM public.shadi_markets m,
     public.shadi_packages p
WHERE mp.market_id = m.id
  AND mp.package_id = p.id
  AND m.market_code = 'PK'
  AND p.package_key IN ('essential', 'classic', 'signature')
  AND mp.price_amount = CASE p.package_key
      WHEN 'essential' THEN 999.00
      WHEN 'classic' THEN 1499.00
      WHEN 'signature' THEN 2499.00
    END;

-- ------------------------------------------------------------------------------
-- 6. Strict RLS & Grants (Admin-only; zero anon access)
-- ------------------------------------------------------------------------------
ALTER TABLE public.shadi_discount_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shadi_discount_redemptions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.shadi_discount_codes FORCE ROW LEVEL SECURITY;
ALTER TABLE public.shadi_discount_redemptions FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.shadi_discount_codes FROM anon, authenticated;
REVOKE ALL ON TABLE public.shadi_discount_redemptions FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shadi_discount_codes TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.shadi_discount_redemptions TO authenticated;

DROP POLICY IF EXISTS "shadi_discount_codes_admin_all" ON public.shadi_discount_codes;
CREATE POLICY "shadi_discount_codes_admin_all"
  ON public.shadi_discount_codes
  FOR ALL
  TO authenticated
  USING (public.is_shadi_admin())
  WITH CHECK (public.is_shadi_admin());

DROP POLICY IF EXISTS "shadi_discount_redemptions_admin_all" ON public.shadi_discount_redemptions;
CREATE POLICY "shadi_discount_redemptions_admin_all"
  ON public.shadi_discount_redemptions
  FOR ALL
  TO authenticated
  USING (public.is_shadi_admin())
  WITH CHECK (public.is_shadi_admin());

-- ------------------------------------------------------------------------------
-- 7. Atomic RPC: Release expired discount reservations
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.shadi_release_expired_reservations(
  p_discount_code_id UUID DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_released_count INTEGER := 0;
  v_rec RECORD;
BEGIN
  FOR v_rec IN
    SELECT r.id, r.discount_code_id
    FROM public.shadi_discount_redemptions r
    WHERE r.status = 'reserved'
      AND r.reserved_until IS NOT NULL
      AND r.reserved_until < NOW()
      AND (p_discount_code_id IS NULL OR r.discount_code_id = p_discount_code_id)
    FOR UPDATE OF r SKIP LOCKED
  LOOP
    UPDATE public.shadi_discount_codes
    SET reserved_count = GREATEST(0, reserved_count - 1)
    WHERE id = v_rec.discount_code_id;

    UPDATE public.shadi_discount_redemptions
    SET status = 'released',
        released_at = NOW(),
        release_reason = 'reservation_expired'
    WHERE id = v_rec.id;

    v_released_count := v_released_count + 1;
  END LOOP;

  RETURN v_released_count;
END;
$$;

REVOKE ALL ON FUNCTION public.shadi_release_expired_reservations(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shadi_release_expired_reservations(UUID) TO service_role;

-- ------------------------------------------------------------------------------
-- 8. Atomic RPC: Create inquiry + reserve discount code (concurrency-safe)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.shadi_create_inquiry_with_discount(
  p_inquiry_code TEXT,
  p_customer_name TEXT,
  p_whatsapp_number TEXT,
  p_customer_email TEXT,
  p_customer_key TEXT,
  p_invitation_type TEXT,
  p_package_key TEXT,
  p_theme_key TEXT,
  p_market_code TEXT,
  p_event_date DATE,
  p_requested_events INTEGER,
  p_preferred_language TEXT,
  p_message TEXT,
  p_referral_source TEXT,
  p_discount_code TEXT,
  p_transactional_consent BOOLEAN,
  p_marketing_consent BOOLEAN,
  p_reservation_hours INTEGER DEFAULT 72
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pkg RECORD;
  v_mkt RECORD;
  v_price RECORD;
  v_code_row RECORD;
  v_base_amount NUMERIC(12, 2);
  v_included_events INTEGER;
  v_requested_events INTEGER;
  v_extra_count INTEGER;
  v_extra_unit NUMERIC(12, 2);
  v_extra_total NUMERIC(12, 2) := 0;
  v_original_amount NUMERIC(12, 2);
  v_discount_amount NUMERIC(12, 2) := 0;
  v_final_amount NUMERIC(12, 2);
  v_norm_code TEXT;
  v_discount_code_id UUID := NULL;
  v_customer_active_count INTEGER := 0;
  v_reserved_until TIMESTAMPTZ := NULL;
  v_inquiry_id UUID;
BEGIN
  -- 1. Resolve active package
  SELECT id, package_key, name, max_events, allowed_themes, is_active
  INTO v_pkg
  FROM public.shadi_packages
  WHERE package_key = p_package_key AND is_active = TRUE
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHADI_ERR:Selected package is not available.';
  END IF;

  -- 2. Resolve enabled market
  SELECT id, market_code, name, currency, extra_event_price, is_enabled
  INTO v_mkt
  FROM public.shadi_markets
  WHERE market_code = upper(trim(p_market_code))
  LIMIT 1;

  IF NOT FOUND OR NOT v_mkt.is_enabled THEN
    RAISE EXCEPTION 'SHADI_ERR:Selected market is not currently available.';
  END IF;

  -- 3. Resolve active package price for market
  SELECT price_amount, is_active
  INTO v_price
  FROM public.shadi_market_prices
  WHERE market_id = v_mkt.id AND package_id = v_pkg.id
  LIMIT 1;

  IF NOT FOUND OR NOT v_price.is_active OR v_price.price_amount IS NULL THEN
    RAISE EXCEPTION 'SHADI_ERR:Pricing for the selected market and package is not currently available.';
  END IF;

  v_base_amount := v_price.price_amount;
  v_included_events := GREATEST(1, COALESCE(v_pkg.max_events, 1));
  v_requested_events := COALESCE(p_requested_events, v_included_events);

  IF v_requested_events < 1 OR v_requested_events > 20 THEN
    RAISE EXCEPTION 'SHADI_ERR:Requested event count must be between 1 and 20.';
  END IF;

  v_extra_count := GREATEST(0, v_requested_events - v_included_events);
  v_extra_unit := v_mkt.extra_event_price;

  IF v_extra_count > 0 THEN
    IF v_extra_unit IS NULL THEN
      RAISE EXCEPTION 'SHADI_ERR:Extra-event pricing is not configured for the selected market.';
    END IF;
    v_extra_total := v_extra_count * v_extra_unit;
  END IF;

  v_original_amount := v_base_amount + v_extra_total;

  -- 4. Optional discount code validation + row lock + reservation
  v_norm_code := NULLIF(upper(trim(COALESCE(p_discount_code, ''))), '');

  IF v_norm_code IS NOT NULL THEN
    IF p_customer_key IS NULL OR char_length(p_customer_key) < 32 THEN
      RAISE EXCEPTION 'SHADI_ERR:Discount verification is temporarily unavailable.';
    END IF;

    -- Lock the code row to prevent concurrent over-reservation
    SELECT *
    INTO v_code_row
    FROM public.shadi_discount_codes
    WHERE code = v_norm_code
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'SHADI_ERR:This discount code is invalid.';
    END IF;

    -- Release any expired reservations for this code first
    PERFORM public.shadi_release_expired_reservations(v_code_row.id);

    -- Re-read counters after releasing expired reservations
    SELECT *
    INTO v_code_row
    FROM public.shadi_discount_codes
    WHERE id = v_code_row.id
    FOR UPDATE;

    IF v_code_row.archived_at IS NOT NULL OR NOT v_code_row.is_active THEN
      RAISE EXCEPTION 'SHADI_ERR:This discount code is no longer active.';
    END IF;

    IF v_code_row.starts_at IS NOT NULL AND v_code_row.starts_at > NOW() THEN
      RAISE EXCEPTION 'SHADI_ERR:This discount code is not active yet.';
    END IF;

    IF v_code_row.expires_at IS NOT NULL AND v_code_row.expires_at <= NOW() THEN
      RAISE EXCEPTION 'SHADI_ERR:This discount code has expired.';
    END IF;

    -- Package eligibility
    IF jsonb_typeof(v_code_row.applicable_packages) = 'array'
       AND jsonb_array_length(v_code_row.applicable_packages) > 0
       AND NOT (v_code_row.applicable_packages ? v_pkg.package_key) THEN
      RAISE EXCEPTION 'SHADI_ERR:This discount code is not valid for the selected package.';
    END IF;

    -- Market eligibility
    IF jsonb_typeof(v_code_row.applicable_markets) = 'array'
       AND jsonb_array_length(v_code_row.applicable_markets) > 0
       AND NOT (v_code_row.applicable_markets ? v_mkt.market_code) THEN
      RAISE EXCEPTION 'SHADI_ERR:This discount code is not valid in the selected market.';
    END IF;

    -- Fixed discount currency compatibility (zero automatic FX conversion)
    IF v_code_row.discount_type = 'fixed' AND v_code_row.currency <> v_mkt.currency THEN
      RAISE EXCEPTION 'SHADI_ERR:This fixed discount code is not valid for the selected currency.';
    END IF;

    -- Overall usage limit (reserved + redeemed)
    IF v_code_row.usage_limit IS NOT NULL
       AND (v_code_row.reserved_count + v_code_row.redeemed_count) >= v_code_row.usage_limit THEN
      RAISE EXCEPTION 'SHADI_ERR:This discount code has reached its usage limit.';
    END IF;

    -- Per-customer usage limit using HMAC customer_key
    IF v_code_row.per_customer_limit IS NOT NULL THEN
      SELECT COUNT(*)
      INTO v_customer_active_count
      FROM public.shadi_discount_redemptions
      WHERE discount_code_id = v_code_row.id
        AND customer_key = p_customer_key
        AND status IN ('reserved', 'redeemed');

      IF v_customer_active_count >= v_code_row.per_customer_limit THEN
        RAISE EXCEPTION 'SHADI_ERR:You have already used this discount code the maximum number of times.';
      END IF;
    END IF;

    -- Compute discount amount server-side
    IF v_code_row.discount_type = 'percent' THEN
      v_discount_amount := ROUND((v_original_amount * v_code_row.discount_value) / 100.0, 2);
    ELSE
      v_discount_amount := v_code_row.discount_value;
    END IF;

    IF v_discount_amount > v_original_amount THEN
      v_discount_amount := v_original_amount;
    END IF;

    v_discount_code_id := v_code_row.id;
    v_reserved_until := NOW() + make_interval(hours => GREATEST(1, COALESCE(p_reservation_hours, 72)));
  END IF;

  v_final_amount := GREATEST(0, v_original_amount - v_discount_amount);

  -- 5. Insert inquiry
  INSERT INTO public.shadi_inquiries (
    inquiry_code,
    customer_name,
    whatsapp_number,
    customer_email,
    invitation_type,
    package_tier,
    theme_key,
    event_date,
    market_code,
    preferred_currency,
    currency,
    included_events,
    extra_event_count,
    requested_events,
    original_amount,
    discount_amount,
    quoted_amount,
    final_agreed_amount,
    discount_code,
    discount_code_id,
    inquiry_status,
    payment_status,
    preferred_language,
    message,
    referral_source,
    transactional_consent,
    marketing_consent
  )
  VALUES (
    p_inquiry_code,
    p_customer_name,
    p_whatsapp_number,
    NULLIF(trim(COALESCE(p_customer_email, '')), ''),
    p_invitation_type,
    v_pkg.package_key,
    p_theme_key,
    p_event_date,
    v_mkt.market_code,
    v_mkt.currency,
    v_mkt.currency,
    v_included_events,
    v_extra_count,
    v_requested_events,
    v_original_amount,
    v_discount_amount,
    v_final_amount,
    NULL,
    v_norm_code,
    v_discount_code_id,
    'new',
    'unpaid',
    p_preferred_language,
    p_message,
    p_referral_source,
    COALESCE(p_transactional_consent, TRUE),
    COALESCE(p_marketing_consent, FALSE)
  )
  RETURNING id INTO v_inquiry_id;

  -- 6. Reserve discount code atomically if applied
  IF v_discount_code_id IS NOT NULL THEN
    INSERT INTO public.shadi_discount_redemptions (
      discount_code_id,
      inquiry_id,
      customer_key,
      code_snapshot,
      market_code,
      package_key,
      currency,
      original_amount,
      discount_amount,
      final_amount,
      status,
      reserved_at,
      reserved_until
    )
    VALUES (
      v_discount_code_id,
      v_inquiry_id,
      p_customer_key,
      v_norm_code,
      v_mkt.market_code,
      v_pkg.package_key,
      v_mkt.currency,
      v_original_amount,
      v_discount_amount,
      v_final_amount,
      'reserved',
      NOW(),
      v_reserved_until
    );

    UPDATE public.shadi_discount_codes
    SET reserved_count = reserved_count + 1
    WHERE id = v_discount_code_id;
  END IF;

  RETURN jsonb_build_object(
    'inquiry_id', v_inquiry_id,
    'inquiry_code', p_inquiry_code,
    'package_name', v_pkg.name,
    'market_name', v_mkt.name,
    'currency', v_mkt.currency,
    'base_amount', v_base_amount,
    'included_events', v_included_events,
    'requested_events', v_requested_events,
    'extra_event_count', v_extra_count,
    'extra_event_unit_price', v_extra_unit,
    'extra_event_total', v_extra_total,
    'original_amount', v_original_amount,
    'discount_code', v_norm_code,
    'discount_amount', v_discount_amount,
    'quoted_amount', v_final_amount,
    'reserved_until', v_reserved_until
  );
END;
$$;

REVOKE ALL ON FUNCTION public.shadi_create_inquiry_with_discount(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, DATE, INTEGER, TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, INTEGER
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shadi_create_inquiry_with_discount(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, DATE, INTEGER, TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, INTEGER
) TO service_role;

-- ------------------------------------------------------------------------------
-- 9. Atomic RPC: Transition redemption status (reserved -> redeemed / released)
--    Validates expiration & never auto-redeems expired/released reservations.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.shadi_transition_discount_redemption(
  p_inquiry_id UUID,
  p_target_status TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_red RECORD;
  v_code RECORD;
  v_customer_active INTEGER := 0;
BEGIN
  IF p_target_status NOT IN ('redeemed', 'released') THEN
    RAISE EXCEPTION 'SHADI_ERR:Invalid target redemption status.';
  END IF;

  -- First peek at the redemption to lock the parent discount code row in a consistent order
  SELECT *
  INTO v_red
  FROM public.shadi_discount_redemptions
  WHERE inquiry_id = p_inquiry_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('changed', FALSE, 'reason', 'no_redemption');
  END IF;

  SELECT *
  INTO v_code
  FROM public.shadi_discount_codes
  WHERE id = v_red.discount_code_id
  FOR UPDATE;

  -- Idempotent no-op if already at target status
  IF v_red.status = p_target_status THEN
    RETURN jsonb_build_object('changed', FALSE, 'status', v_red.status);
  END IF;

  -- Release expired reservations for this code (including this row if expired)
  IF v_red.status = 'reserved'
     AND v_red.reserved_until IS NOT NULL
     AND v_red.reserved_until < NOW() THEN
    UPDATE public.shadi_discount_codes
    SET reserved_count = GREATEST(0, reserved_count - 1)
    WHERE id = v_code.id;

    UPDATE public.shadi_discount_redemptions
    SET status = 'released',
        released_at = NOW(),
        release_reason = 'reservation_expired'
    WHERE id = v_red.id;

    IF p_target_status = 'redeemed' THEN
      RAISE EXCEPTION 'SHADI_ERR:The discount reservation for this inquiry has expired and has been released. Review and revalidate the quote before confirming the order.';
    END IF;

    RETURN jsonb_build_object('changed', TRUE, 'previous', 'reserved', 'status', 'released', 'reason', 'reservation_expired');
  END IF;

  -- Also release any OTHER expired reservations on the same code before validating limits
  PERFORM public.shadi_release_expired_reservations(v_code.id);

  -- Re-read code row after cleanup
  SELECT *
  INTO v_code
  FROM public.shadi_discount_codes
  WHERE id = v_code.id
  FOR UPDATE;

  IF v_red.status = 'reserved' AND p_target_status = 'redeemed' THEN
    -- Revalidate code is still active and within its validity window
    IF v_code.archived_at IS NOT NULL OR NOT v_code.is_active THEN
      RAISE EXCEPTION 'SHADI_ERR:Cannot redeem this discount because the code is no longer active. Review and revalidate the quote before confirming.';
    END IF;

    IF v_code.expires_at IS NOT NULL AND v_code.expires_at <= NOW() THEN
      RAISE EXCEPTION 'SHADI_ERR:Cannot redeem this discount because the code has expired. Review and revalidate the quote before confirming.';
    END IF;

    IF v_code.per_customer_limit IS NOT NULL THEN
      SELECT COUNT(*)
      INTO v_customer_active
      FROM public.shadi_discount_redemptions
      WHERE discount_code_id = v_code.id
        AND customer_key = v_red.customer_key
        AND status IN ('reserved', 'redeemed')
        AND id <> v_red.id;

      IF v_customer_active >= v_code.per_customer_limit THEN
        RAISE EXCEPTION 'SHADI_ERR:Cannot redeem this discount because the per-customer limit has already been reached.';
      END IF;
    END IF;

    UPDATE public.shadi_discount_codes
    SET reserved_count = GREATEST(0, reserved_count - 1),
        redeemed_count = redeemed_count + 1
    WHERE id = v_code.id;

    UPDATE public.shadi_discount_redemptions
    SET status = 'redeemed',
        redeemed_at = NOW(),
        reserved_until = NULL
    WHERE id = v_red.id;

  ELSIF v_red.status = 'reserved' AND p_target_status = 'released' THEN
    UPDATE public.shadi_discount_codes
    SET reserved_count = GREATEST(0, reserved_count - 1)
    WHERE id = v_code.id;

    UPDATE public.shadi_discount_redemptions
    SET status = 'released',
        released_at = NOW(),
        release_reason = COALESCE(NULLIF(trim(p_reason), ''), 'order_declined_or_cancelled')
    WHERE id = v_red.id;

  ELSIF v_red.status = 'redeemed' AND p_target_status = 'released' THEN
    UPDATE public.shadi_discount_codes
    SET redeemed_count = GREATEST(0, redeemed_count - 1)
    WHERE id = v_code.id;

    UPDATE public.shadi_discount_redemptions
    SET status = 'released',
        released_at = NOW(),
        release_reason = COALESCE(NULLIF(trim(p_reason), ''), 'order_cancelled_or_declined')
    WHERE id = v_red.id;

  ELSIF v_red.status = 'released' AND p_target_status = 'redeemed' THEN
    -- Never auto-redeem a previously released or expired reservation without explicit review
    RAISE EXCEPTION 'SHADI_ERR:This discount reservation was previously released or expired and cannot be redeemed automatically. Review and revalidate the quote before confirming.';
  END IF;

  RETURN jsonb_build_object('changed', TRUE, 'previous', v_red.status, 'status', p_target_status);
END;
$$;

REVOKE ALL ON FUNCTION public.shadi_transition_discount_redemption(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shadi_transition_discount_redemption(UUID, TEXT, TEXT) TO service_role;

-- ------------------------------------------------------------------------------
-- 10. Atomic RPC: Update inquiry + transition discount redemption in ONE transaction
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.shadi_update_inquiry_with_redemption(
  p_inquiry_id UUID,
  p_patch JSONB,
  p_target_redemption_status TEXT DEFAULT NULL,
  p_release_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inquiry public.shadi_inquiries%ROWTYPE;
BEGIN
  -- 1. If a redemption transition is required, perform it atomically first.
  --    If it raises SHADI_ERR, the entire transaction rolls back.
  IF p_target_redemption_status IS NOT NULL THEN
    PERFORM public.shadi_transition_discount_redemption(
      p_inquiry_id,
      p_target_redemption_status,
      p_release_reason
    );
  END IF;

  -- 2. Apply allowlisted inquiry patch inside the same transaction
  UPDATE public.shadi_inquiries
  SET
    customer_name = CASE WHEN p_patch ? 'customer_name' THEN (p_patch->>'customer_name') ELSE customer_name END,
    whatsapp_number = CASE WHEN p_patch ? 'whatsapp_number' THEN (p_patch->>'whatsapp_number') ELSE whatsapp_number END,
    customer_email = CASE WHEN p_patch ? 'customer_email' THEN NULLIF(p_patch->>'customer_email', '') ELSE customer_email END,
    invitation_type = CASE WHEN p_patch ? 'invitation_type' THEN (p_patch->>'invitation_type') ELSE invitation_type END,
    package_tier = CASE WHEN p_patch ? 'package_tier' THEN (p_patch->>'package_tier') ELSE package_tier END,
    theme_key = CASE WHEN p_patch ? 'theme_key' THEN (p_patch->>'theme_key') ELSE theme_key END,
    event_date = CASE WHEN p_patch ? 'event_date' THEN NULLIF(p_patch->>'event_date', '')::DATE ELSE event_date END,
    market_code = CASE WHEN p_patch ? 'market_code' THEN (p_patch->>'market_code') ELSE market_code END,
    preferred_currency = CASE WHEN p_patch ? 'preferred_currency' THEN (p_patch->>'preferred_currency') ELSE preferred_currency END,
    quoted_amount = CASE WHEN p_patch ? 'quoted_amount' THEN NULLIF(p_patch->>'quoted_amount', '')::NUMERIC(12, 2) ELSE quoted_amount END,
    final_agreed_amount = CASE WHEN p_patch ? 'final_agreed_amount' THEN NULLIF(p_patch->>'final_agreed_amount', '')::NUMERIC(12, 2) ELSE final_agreed_amount END,
    inquiry_status = CASE WHEN p_patch ? 'inquiry_status' THEN (p_patch->>'inquiry_status') ELSE inquiry_status END,
    decision_at = CASE WHEN p_patch ? 'decision_at' THEN NULLIF(p_patch->>'decision_at', '')::TIMESTAMPTZ ELSE decision_at END,
    payment_status = CASE WHEN p_patch ? 'payment_status' THEN NULLIF(p_patch->>'payment_status', '') ELSE payment_status END,
    payment_amount = CASE WHEN p_patch ? 'payment_amount' THEN NULLIF(p_patch->>'payment_amount', '')::NUMERIC(12, 2) ELSE payment_amount END,
    currency = CASE WHEN p_patch ? 'currency' THEN (p_patch->>'currency') ELSE currency END,
    referral_source = CASE WHEN p_patch ? 'referral_source' THEN NULLIF(p_patch->>'referral_source', '') ELSE referral_source END,
    discount_note = CASE WHEN p_patch ? 'discount_note' THEN NULLIF(p_patch->>'discount_note', '') ELSE discount_note END,
    admin_notes = CASE WHEN p_patch ? 'admin_notes' THEN NULLIF(p_patch->>'admin_notes', '') ELSE admin_notes END,
    invitation_id = CASE WHEN p_patch ? 'invitation_id' THEN NULLIF(p_patch->>'invitation_id', '')::UUID ELSE invitation_id END
  WHERE id = p_inquiry_id
  RETURNING * INTO v_inquiry;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHADI_ERR:Inquiry not found.';
  END IF;

  RETURN to_jsonb(v_inquiry);
END;
$$;

REVOKE ALL ON FUNCTION public.shadi_update_inquiry_with_redemption(UUID, JSONB, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shadi_update_inquiry_with_redemption(UUID, JSONB, TEXT, TEXT) TO service_role;
