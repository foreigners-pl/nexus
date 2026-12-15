-- Migration 57: Allow reusable agreement templates for free-text/custom services
-- Templates linked to catalog services still use service_id. Custom service
-- templates use service_id NULL plus a case-insensitive service_name key.

ALTER TABLE agreement_templates
  ADD COLUMN IF NOT EXISTS service_name TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS agreement_templates_custom_service_name_unique
  ON agreement_templates ((lower(service_name)))
  WHERE service_id IS NULL AND service_name IS NOT NULL;
