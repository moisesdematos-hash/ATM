-- =============================================================================
-- CargaAO — Migração 0004: Penalty Protection Engine e Políticas RLS
-- =============================================================================

-- Garantir que nenhuma penalização aplicada existe sem explicação auditável
ALTER TABLE public.penalties
  DROP CONSTRAINT IF EXISTS chk_penalties_explanation_not_empty;
ALTER TABLE public.penalties
  ADD CONSTRAINT chk_penalties_explanation_not_empty
  CHECK (length(trim(decision_explanation)) >= 10);

-- -----------------------------------------------------------------------------
-- POLÍTICAS RLS: PENALIZAÇÕES, CONTESTAÇÕES E ATRIBUIÇÕES
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS penalties_select_own_or_admin ON public.penalties;
CREATE POLICY penalties_select_own_or_admin ON public.penalties
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS penalties_admin_write ON public.penalties;
CREATE POLICY penalties_admin_write ON public.penalties
  FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS penalties_admin_update ON public.penalties;
CREATE POLICY penalties_admin_update ON public.penalties
  FOR UPDATE USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS penalty_appeals_select_own_or_admin ON public.penalty_appeals;
CREATE POLICY penalty_appeals_select_own_or_admin ON public.penalty_appeals
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS penalty_appeals_insert_own ON public.penalty_appeals;
CREATE POLICY penalty_appeals_insert_own ON public.penalty_appeals
  FOR INSERT WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS penalty_appeals_admin_update ON public.penalty_appeals;
CREATE POLICY penalty_appeals_admin_update ON public.penalty_appeals
  FOR UPDATE USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS booking_assignments_select_own_or_admin ON public.booking_assignments;
CREATE POLICY booking_assignments_select_own_or_admin ON public.booking_assignments
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.transporters t
      WHERE t.id = transporter_id AND t.user_id = auth.uid()
    )
  );
