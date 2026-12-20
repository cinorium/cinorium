-- ==============================================================================
-- Cinorium Smart Digital Invitations — Phase 3 Migration
-- Adds invitation language, section visibility, indexability toggle,
-- inquiry preferred_language/message, and aligns inquiry_status CHECK constraint.
--
-- Does NOT modify Phase 1 or Phase 2 migrations or Cinorium Signals tables.
-- Does NOT create shadi_rsvps (RSVP remains WhatsApp-only).
-- Strict RLS preserved: zero permissive USING (true) policies.
-- Apply manually in Supabase SQL Editor after reviewing.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Extend shadi_invitations for Phase 3 editor & public rendering
-- ------------------------------------------------------------------------------
ALTER TABLE public.shadi_invitations
  ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS visible_sections JSONB NOT NULL DEFAULT '{"countdown":true,"parents":true,"culturalWording":true,"events":true,"maps":true,"calendar":true,"rsvp":true,"qr":true}'::jsonb,
  ADD COLUMN IF NOT EXISTS is_indexable BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS reference_image_url TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'shadi_invitations_language_check'
  ) THEN
    ALTER TABLE public.shadi_invitations
      ADD CONSTRAINT shadi_invitations_language_check
      CHECK (language IN ('en', 'ur', 'bilingual'));
  END IF;
END $$;

-- Grant anon SELECT only on new public display columns
GRANT SELECT (
  language,
  visible_sections,
  is_indexable
) ON TABLE public.shadi_invitations TO anon;

-- ------------------------------------------------------------------------------
-- 2. Extend shadi_inquiries for Phase 3 public inquiry form & 'paid' status
-- ------------------------------------------------------------------------------
ALTER TABLE public.shadi_inquiries
  ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS message TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'shadi_inquiries_preferred_language_check'
  ) THEN
    ALTER TABLE public.shadi_inquiries
      ADD CONSTRAINT shadi_inquiries_preferred_language_check
      CHECK (preferred_language IN ('en', 'ur', 'bilingual'));
  END IF;
END $$;

-- Align inquiry_status CHECK constraint with Phase 2/3 statuses (adds 'paid')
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
  CHECK (inquiry_status IN ('new', 'contacted', 'confirmed', 'paid', 'in_progress', 'live', 'completed', 'cancelled'));
