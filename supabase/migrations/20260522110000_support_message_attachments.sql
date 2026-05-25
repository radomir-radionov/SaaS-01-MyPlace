-- Optional file attachments for platform contact/support messages (private storage).

ALTER TABLE public.support_messages
    ADD COLUMN IF NOT EXISTS attachments JSONB NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.support_messages.attachments IS
    'Array of metadata objects: [{ object_path, original_filename, content_type, size_bytes }]. Objects live in bucket support-contact-uploads.';

INSERT INTO storage.buckets (id, name, public)
VALUES ('support-contact-uploads', 'support-contact-uploads', false)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;
