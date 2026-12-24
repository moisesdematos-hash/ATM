-- =============================================================================
-- CargaAO — Migração 0007: Pagamentos, Comissões, Subscrições e RLS
-- =============================================================================

DROP POLICY IF EXISTS payments_participants_or_admin ON public.payments;
CREATE POLICY payments_participants_or_admin ON public.payments
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS commissions_transporter_or_admin ON public.commissions;
CREATE POLICY commissions_transporter_or_admin ON public.commissions
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS subscriptions_own_or_admin ON public.subscriptions;
CREATE POLICY subscriptions_own_or_admin ON public.subscriptions
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS notifications_own_or_admin ON public.notifications;
CREATE POLICY notifications_own_or_admin ON public.notifications
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());
