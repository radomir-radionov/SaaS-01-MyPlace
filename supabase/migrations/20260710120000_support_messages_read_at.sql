-- Platform admin support inbox: track when a message was marked read.

ALTER TABLE public.support_messages
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

COMMENT ON COLUMN public.support_messages.read_at IS
  'When a platform admin marked the message as read (null = unread).';

CREATE INDEX IF NOT EXISTS support_messages_unread_created_at_idx
  ON public.support_messages (created_at DESC)
  WHERE read_at IS NULL;
