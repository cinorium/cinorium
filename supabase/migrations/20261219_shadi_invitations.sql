-- ==============================================================================
-- Cinorium Smart Digital Invitations (Phase 1 Foundation)
-- Prefix: shadi_ (isolated from existing Cinorium Signals tables)
--
-- MVP Scope Notes:
-- - RSVP is WhatsApp-only (no shadi_rsvps table created).
-- - No fixed guest limits or household invitation limits.
-- - Optional self-reported guest count (show_guest_count) defaults to FALSE
--   so it remains hidden by default for international customers and can be
--   enabled per invitation (e.g., Pakistan and India).
-- - Strict Row Level Security: zero permissive USING (true) policies.
--
-- Apply manually in the Supabase SQL Editor or via Supabase CLI.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- Helper: Updated-at trigger function (isolated name to avoid collisions)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.shadi_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- Helper: Owner/Admin authorization check for RLS policies
-- Requires an authenticated Supabase Auth user with app_metadata.role = 'admin'.
-- Note: app_metadata can only be set server-side / in Supabase Dashboard and
-- cannot be self-modified by users.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_shadi_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    auth.role() = 'authenticated'
    AND COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin';
$$;

REVOKE ALL ON FUNCTION public.is_shadi_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_shadi_admin() TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 1. shadi_invitations
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shadi_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE
    CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 120),
  invitation_type TEXT NOT NULL DEFAULT 'wedding'
    CHECK (invitation_type IN ('wedding', 'baat_pakki', 'engagement', 'custom')),
  package_tier TEXT NOT NULL DEFAULT 'essential'
    CHECK (char_length(trim(package_tier)) > 0),
  theme_key TEXT NOT NULL DEFAULT 'classic'
    CHECK (char_length(trim(theme_key)) > 0),
  theme_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  couple_names TEXT NOT NULL
    CHECK (char_length(trim(couple_names)) > 0),
  parents_names TEXT,
  heading TEXT NOT NULL
    CHECK (char_length(trim(heading)) > 0),
  subtitle TEXT,
  cultural_wording TEXT,
  primary_event_date TIMESTAMPTZ,
  timezone TEXT NOT NULL DEFAULT 'Asia/Karachi',
  rsvp_whatsapp_number TEXT,
  show_guest_count BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ,
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'expired', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shadi_invitations_slug
  ON public.shadi_invitations (slug);

CREATE INDEX IF NOT EXISTS idx_shadi_invitations_status_expires
  ON public.shadi_invitations (publication_status, expires_at);

CREATE INDEX IF NOT EXISTS idx_shadi_invitations_created_at
  ON public.shadi_invitations (created_at DESC);

DROP TRIGGER IF EXISTS trg_shadi_invitations_updated_at ON public.shadi_invitations;
CREATE TRIGGER trg_shadi_invitations_updated_at
  BEFORE UPDATE ON public.shadi_invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.shadi_set_updated_at();

-- ------------------------------------------------------------------------------
-- 2. shadi_events (Multiple events per invitation)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shadi_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invitation_id UUID NOT NULL
    REFERENCES public.shadi_invitations(id) ON DELETE CASCADE,
  title TEXT NOT NULL
    CHECK (char_length(trim(title)) > 0),
  event_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  timezone TEXT NOT NULL DEFAULT 'Asia/Karachi',
  venue_name TEXT NOT NULL
    CHECK (char_length(trim(venue_name)) > 0),
  venue_address TEXT,
  google_maps_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  event_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shadi_events_invitation_order
  ON public.shadi_events (invitation_id, sort_order ASC, event_date ASC);

DROP TRIGGER IF EXISTS trg_shadi_events_updated_at ON public.shadi_events;
CREATE TRIGGER trg_shadi_events_updated_at
  BEFORE UPDATE ON public.shadi_events
  FOR EACH ROW
  EXECUTE FUNCTION public.shadi_set_updated_at();

-- ------------------------------------------------------------------------------
-- 3. shadi_inquiries (Lightweight inquiry & order register — strictly private)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shadi_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_code TEXT NOT NULL UNIQUE
    CHECK (inquiry_code ~ '^SHD-[0-9]{4}-[A-Z0-9]{4,10}$'),
  customer_name TEXT NOT NULL
    CHECK (char_length(trim(customer_name)) > 0),
  whatsapp_number TEXT NOT NULL
    CHECK (char_length(trim(whatsapp_number)) > 0),
  invitation_type TEXT NOT NULL DEFAULT 'wedding'
    CHECK (invitation_type IN ('wedding', 'baat_pakki', 'engagement', 'custom')),
  package_tier TEXT NOT NULL
    CHECK (char_length(trim(package_tier)) > 0),
  theme_key TEXT NOT NULL
    CHECK (char_length(trim(theme_key)) > 0),
  inquiry_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  event_date DATE,
  inquiry_status TEXT NOT NULL DEFAULT 'new'
    CHECK (inquiry_status IN ('new', 'contacted', 'confirmed', 'in_progress', 'live', 'completed', 'cancelled')),
  payment_amount NUMERIC(12, 2)
    CHECK (payment_amount IS NULL OR payment_amount >= 0),
  payment_status TEXT
    CHECK (payment_status IS NULL OR payment_status IN ('unpaid', 'partial', 'paid', 'refunded')),
  currency TEXT NOT NULL DEFAULT 'PKR'
    CHECK (char_length(trim(currency)) BETWEEN 3 AND 10),
  referral_source TEXT,
  admin_notes TEXT,
  invitation_id UUID
    REFERENCES public.shadi_invitations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shadi_inquiries_code
  ON public.shadi_inquiries (inquiry_code);

CREATE INDEX IF NOT EXISTS idx_shadi_inquiries_status
  ON public.shadi_inquiries (inquiry_status);

CREATE INDEX IF NOT EXISTS idx_shadi_inquiries_inquiry_date
  ON public.shadi_inquiries (inquiry_date DESC);

CREATE INDEX IF NOT EXISTS idx_shadi_inquiries_invitation_id
  ON public.shadi_inquiries (invitation_id);

DROP TRIGGER IF EXISTS trg_shadi_inquiries_updated_at ON public.shadi_inquiries;
CREATE TRIGGER trg_shadi_inquiries_updated_at
  BEFORE UPDATE ON public.shadi_inquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.shadi_set_updated_at();

-- ------------------------------------------------------------------------------
-- Row Level Security (Strict — Fail Closed)
-- ------------------------------------------------------------------------------
ALTER TABLE public.shadi_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shadi_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shadi_inquiries ENABLE ROW LEVEL SECURITY;

-- Force RLS even for table owners where applicable (service_role still bypasses).
ALTER TABLE public.shadi_invitations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.shadi_events FORCE ROW LEVEL SECURITY;
ALTER TABLE public.shadi_inquiries FORCE ROW LEVEL SECURITY;

-- Remove broad default privileges from anon/authenticated and grant explicitly
REVOKE ALL ON TABLE public.shadi_invitations FROM anon, authenticated;
REVOKE ALL ON TABLE public.shadi_events FROM anon, authenticated;
REVOKE ALL ON TABLE public.shadi_inquiries FROM anon, authenticated;

-- Admin gets full table privileges (still enforced by RLS is_shadi_admin())
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shadi_invitations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shadi_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.shadi_inquiries TO authenticated;

-- Anon gets SELECT ONLY on public display columns (excludes admin/audit timestamps)
GRANT SELECT (
  id,
  slug,
  invitation_type,
  package_tier,
  theme_key,
  theme_config,
  couple_names,
  parents_names,
  heading,
  subtitle,
  cultural_wording,
  primary_event_date,
  timezone,
  rsvp_whatsapp_number,
  show_guest_count,
  expires_at,
  publication_status
) ON TABLE public.shadi_invitations TO anon;

GRANT SELECT (
  id,
  invitation_id,
  title,
  event_date,
  start_time,
  end_time,
  timezone,
  venue_name,
  venue_address,
  google_maps_url,
  sort_order,
  event_config
) ON TABLE public.shadi_events TO anon;

-- shadi_inquiries: ZERO grants to anon (cannot read, insert, update, or delete directly).
-- Public inquiry submissions will go through a validated server-side API route later.

-- ── Policies: shadi_invitations ───────────────────────────────────────────────
DROP POLICY IF EXISTS "shadi_invitations_public_read" ON public.shadi_invitations;
CREATE POLICY "shadi_invitations_public_read"
  ON public.shadi_invitations
  FOR SELECT
  TO anon
  USING (
    publication_status = 'published'
    AND (expires_at IS NULL OR expires_at > NOW())
  );

DROP POLICY IF EXISTS "shadi_invitations_admin_all" ON public.shadi_invitations;
CREATE POLICY "shadi_invitations_admin_all"
  ON public.shadi_invitations
  FOR ALL
  TO authenticated
  USING (public.is_shadi_admin())
  WITH CHECK (public.is_shadi_admin());

-- ── Policies: shadi_events ────────────────────────────────────────────────────
DROP POLICY IF EXISTS "shadi_events_public_read" ON public.shadi_events;
CREATE POLICY "shadi_events_public_read"
  ON public.shadi_events
  FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1
      FROM public.shadi_invitations inv
      WHERE inv.id = shadi_events.invitation_id
        AND inv.publication_status = 'published'
        AND (inv.expires_at IS NULL OR inv.expires_at > NOW())
    )
  );

DROP POLICY IF EXISTS "shadi_events_admin_all" ON public.shadi_events;
CREATE POLICY "shadi_events_admin_all"
  ON public.shadi_events
  FOR ALL
  TO authenticated
  USING (public.is_shadi_admin())
  WITH CHECK (public.is_shadi_admin());

-- ── Policies: shadi_inquiries ─────────────────────────────────────────────────
-- Strictly admin-only. No anon policies exist (RLS denies anon by default).
DROP POLICY IF EXISTS "shadi_inquiries_admin_all" ON public.shadi_inquiries;
CREATE POLICY "shadi_inquiries_admin_all"
  ON public.shadi_inquiries
  FOR ALL
  TO authenticated
  USING (public.is_shadi_admin())
  WITH CHECK (public.is_shadi_admin());
