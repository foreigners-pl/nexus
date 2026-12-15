-- Migration 55: Generated service agreement system
-- Adds editable per-service HTML templates and freezes generation/signing data
-- on each case agreement. Existing legacy agreement rows are preserved.

-- Base tables (already present in production, kept here for reproducibility)
CREATE TABLE IF NOT EXISTS case_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  token UUID NOT NULL DEFAULT gen_random_uuid(),
  status TEXT NOT NULL DEFAULT 'created',
  sent_at TIMESTAMPTZ,
  sent_by UUID REFERENCES users(id),
  open_count INTEGER NOT NULL DEFAULT 0,
  last_opened_at TIMESTAMPTZ,
  signed_at TIMESTAMPTZ,
  signer_name TEXT,
  signer_email TEXT,
  signer_pesel TEXT,
  signer_id_number TEXT,
  signer_ip TEXT,
  signer_user_agent TEXT,
  signature_data TEXT,
  custom_document_path TEXT,
  signed_document_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(case_id),
  UNIQUE(token)
);

CREATE TABLE IF NOT EXISTS agreement_opens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id UUID NOT NULL REFERENCES case_agreements(id) ON DELETE CASCADE,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- HTML-editable templates, one active template per service.
CREATE TABLE IF NOT EXISTS agreement_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID REFERENCES services(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  html TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS agreement_templates_service_unique
  ON agreement_templates(service_id)
  WHERE service_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_agreement_templates_service ON agreement_templates(service_id);
CREATE INDEX IF NOT EXISTS idx_agreement_opens_agreement ON agreement_opens(agreement_id);

-- Generated-agreement snapshot fields. template_html is intentionally copied
-- onto the agreement so later template edits never mutate agreements already sent.
ALTER TABLE case_agreements
  ADD COLUMN IF NOT EXISTS template_id UUID REFERENCES agreement_templates(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS template_html TEXT,
  ADD COLUMN IF NOT EXISTS service_id UUID REFERENCES services(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS service_name TEXT,
  ADD COLUMN IF NOT EXISTS total_fee NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS installments JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS generated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS generated_by UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS signed_rendered_html TEXT,
  ADD COLUMN IF NOT EXISTS client_birth_date DATE,
  ADD COLUMN IF NOT EXISTS client_nationality TEXT,
  ADD COLUMN IF NOT EXISTS client_address TEXT,
  ADD COLUMN IF NOT EXISTS purpose_of_residence TEXT,
  ADD COLUMN IF NOT EXISTS case_number TEXT,
  ADD COLUMN IF NOT EXISTS authority TEXT,
  ADD COLUMN IF NOT EXISTS selected_package TEXT;

-- RLS: staff use the app while signed in; public signing is performed through
-- server-side token-scoped helpers using the service role.
ALTER TABLE case_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE agreement_opens ENABLE ROW LEVEL SECURITY;
ALTER TABLE agreement_templates ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='case_agreements' AND policyname='staff access') THEN
    CREATE POLICY "staff access" ON case_agreements FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='agreement_opens' AND policyname='staff read') THEN
    CREATE POLICY "staff read" ON agreement_opens FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='agreement_templates' AND policyname='staff access') THEN
    CREATE POLICY "staff access" ON agreement_templates FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
