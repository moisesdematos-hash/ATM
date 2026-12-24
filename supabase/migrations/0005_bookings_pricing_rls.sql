-- =============================================================================
-- CargaAO — Migração 0005: Pedidos, Smart Pricing e Políticas RLS
-- =============================================================================

-- Impedir alteração de preço em cotações bloqueadas (confirmadas pelo cliente)
CREATE OR REPLACE FUNCTION public.prevent_locked_quote_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.is_locked = TRUE AND NEW.total_price_aoa <> OLD.total_price_aoa THEN
    RAISE EXCEPTION 'Não é permitido alterar o preço de uma cotação já confirmada e bloqueada.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_pricing_quotes_lock ON public.pricing_quotes;
CREATE TRIGGER trg_pricing_quotes_lock
  BEFORE UPDATE ON public.pricing_quotes
  FOR EACH ROW EXECUTE FUNCTION public.prevent_locked_quote_mutation();

-- -----------------------------------------------------------------------------
-- POLÍTICAS RLS: BOOKINGS E PRICING QUOTES
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS bookings_select_participants_or_admin ON public.bookings;
CREATE POLICY bookings_select_participants_or_admin ON public.bookings
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND c.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS bookings_insert_customer_or_admin ON public.bookings;
CREATE POLICY bookings_insert_customer_or_admin ON public.bookings
  FOR INSERT WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS bookings_update_participants_or_admin ON public.bookings;
CREATE POLICY bookings_update_participants_or_admin ON public.bookings
  FOR UPDATE USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND c.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS pricing_quotes_select_authenticated ON public.pricing_quotes;
CREATE POLICY pricing_quotes_select_authenticated ON public.pricing_quotes
  FOR SELECT USING (auth.uid() IS NOT NULL OR public.is_admin());

DROP POLICY IF EXISTS pricing_quotes_insert_authenticated ON public.pricing_quotes;
CREATE POLICY pricing_quotes_insert_authenticated ON public.pricing_quotes
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL OR public.is_admin());
