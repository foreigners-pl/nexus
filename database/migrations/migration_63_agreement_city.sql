-- Migration 63: city merge field for agreement templates
ALTER TABLE case_agreements ADD COLUMN IF NOT EXISTS city TEXT;
