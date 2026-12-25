-- =============================================================================
-- CargaAO — Migração 0009: Central de Comunicação por Pedido (RLS + Realtime)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.booking_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  booking_stop_id UUID REFERENCES public.booking_stops(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'escalated', 'closed')),
  is_escalated_to_admin BOOLEAN NOT NULL DEFAULT FALSE,
  escalation_reason TEXT,
  escalated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (booking_id, booking_stop_id)
);

CREATE TABLE IF NOT EXISTS public.booking_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES public.booking_threads(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.users(id),
  sender_role user_role NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text'
    CHECK (message_type IN ('text', 'quick_reply', 'incident', 'system', 'admin_mediation')),
  body TEXT NOT NULL CHECK (length(trim(body)) >= 1),
  location GEOGRAPHY(Point, 4326),
  attachment_path TEXT,
  client_message_id TEXT UNIQUE, -- Idempotência para envio offline no PWA
  is_flagged_for_review BOOLEAN NOT NULL DEFAULT FALSE,
  flag_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_booking_threads_booking ON public.booking_threads(booking_id);
CREATE INDEX IF NOT EXISTS idx_booking_messages_thread ON public.booking_messages(thread_id, created_at);

DROP TRIGGER IF EXISTS trg_booking_threads_updated_at ON public.booking_threads;
CREATE TRIGGER trg_booking_threads_updated_at
  BEFORE UPDATE ON public.booking_threads
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE public.booking_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_messages ENABLE ROW LEVEL SECURITY;

-- Apenas cliente dono, transportador atribuído ou admin acedem à conversa do pedido
DROP POLICY IF EXISTS booking_threads_participants_or_admin ON public.booking_threads;
CREATE POLICY booking_threads_participants_or_admin ON public.booking_threads
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.bookings b
      LEFT JOIN public.customers c ON c.id = b.customer_id
      LEFT JOIN public.transporters t ON t.id = b.transporter_id
      WHERE b.id = booking_id
        AND (c.user_id = auth.uid() OR t.user_id = auth.uid())
    )
  )
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.bookings b
      LEFT JOIN public.customers c ON c.id = b.customer_id
      LEFT JOIN public.transporters t ON t.id = b.transporter_id
      WHERE b.id = booking_id
        AND (c.user_id = auth.uid() OR t.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS booking_messages_participants_or_admin ON public.booking_messages;
CREATE POLICY booking_messages_participants_or_admin ON public.booking_messages
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.booking_threads bt
      JOIN public.bookings b ON b.id = bt.booking_id
      LEFT JOIN public.customers c ON c.id = b.customer_id
      LEFT JOIN public.transporters t ON t.id = b.transporter_id
      WHERE bt.id = thread_id
        AND (c.user_id = auth.uid() OR t.user_id = auth.uid())
    )
  )
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.booking_threads bt
      JOIN public.bookings b ON b.id = bt.booking_id
      LEFT JOIN public.customers c ON c.id = b.customer_id
      LEFT JOIN public.transporters t ON t.id = b.transporter_id
      WHERE bt.id = thread_id
        AND (c.user_id = auth.uid() OR t.user_id = auth.uid())
    )
  );

-- Privilégios mínimos (RLS mantém-se 100% activo)
GRANT SELECT, INSERT, UPDATE ON public.booking_threads TO authenticated;
GRANT SELECT, INSERT ON public.booking_messages TO authenticated;

-- Activar publicação Realtime (idempotente)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.booking_messages;
    EXCEPTION WHEN duplicate_object THEN NULL; END;
  END IF;
END $$;
