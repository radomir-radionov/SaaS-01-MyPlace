-- Privacy consent audit fields for Belarus Law 99-Z compliance.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS privacy_policy_version TEXT,
  ADD COLUMN IF NOT EXISTS privacy_consented_at TIMESTAMPTZ;

COMMENT ON COLUMN public.profiles.privacy_policy_version IS
  'Version of the privacy policy accepted at registration.';
COMMENT ON COLUMN public.profiles.privacy_consented_at IS
  'Timestamp when the user gave consent to personal data processing.';
