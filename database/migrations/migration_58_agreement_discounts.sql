-- Migration 58: Itemized discounts on generated service agreements

ALTER TABLE case_agreements
  ADD COLUMN IF NOT EXISTS base_fee NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS discounts JSONB NOT NULL DEFAULT '[]'::jsonb;
