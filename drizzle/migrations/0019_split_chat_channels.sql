ALTER TABLE public.messages ADD COLUMN channel text NOT NULL DEFAULT 'support';
ALTER TABLE public.messages ALTER COLUMN channel DROP DEFAULT;
ALTER TABLE public.messages ADD CONSTRAINT messages_channel_check CHECK (channel IN ('support','topup'));
CREATE INDEX messages_user_channel_created_idx ON public.messages (user_id, channel, created_at);

-- Writers that do not name a chat (the Telegram bot reply) answer in the chat the customer wrote in last.
CREATE OR REPLACE FUNCTION public.messages_default_channel() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.channel IS NULL THEN
    SELECT m.channel INTO NEW.channel FROM public.messages m
      WHERE m.user_id = NEW.user_id AND m.sender_id = m.user_id
      ORDER BY m.created_at DESC LIMIT 1;
    NEW.channel := COALESCE(NEW.channel, 'support');
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.messages_default_channel() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER messages_default_channel BEFORE INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.messages_default_channel();