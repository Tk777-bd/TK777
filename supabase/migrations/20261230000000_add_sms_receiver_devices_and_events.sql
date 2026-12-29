CREATE TABLE IF NOT EXISTS public.sms_receiver_devices (
  device_id text PRIMARY KEY,
  token_hash text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  last_seen_at timestamptz,
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_sms_receiver_devices_status
  ON public.sms_receiver_devices(status, created_at);

CREATE TABLE IF NOT EXISTS public.sms_receiver_events (
  id text PRIMARY KEY,
  device_id text NOT NULL REFERENCES public.sms_receiver_devices(device_id),
  provider text NOT NULL CHECK (provider IN ('bKash','Nagad')),
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  trx_id text NOT NULL,
  sender text NOT NULL DEFAULT '',
  received_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending_review',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sms_receiver_events_provider_trx_unique UNIQUE(provider, trx_id)
);
CREATE INDEX IF NOT EXISTS idx_sms_receiver_events_created
  ON public.sms_receiver_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sms_receiver_events_device
  ON public.sms_receiver_events(device_id, created_at DESC);

ALTER TABLE public.sms_receiver_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sms_receiver_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sms_receiver_devices FROM anon, authenticated;
REVOKE ALL ON public.sms_receiver_events FROM anon, authenticated;
