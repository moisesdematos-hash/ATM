-- =============================================================================
-- CargaAO — Migração 0006: Multi-Stop Delivery, Proof of Delivery e RLS
-- =============================================================================

-- Políticas RLS para paragens, itens, eventos, comprovativos e incidentes
DROP POLICY IF EXISTS booking_stops_participants_or_admin ON public.booking_stops;
CREATE POLICY booking_stops_participants_or_admin ON public.booking_stops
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

DROP POLICY IF EXISTS booking_stop_items_participants_or_admin ON public.booking_stop_items;
CREATE POLICY booking_stop_items_participants_or_admin ON public.booking_stop_items
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.booking_stops bs
      JOIN public.bookings b ON b.id = bs.booking_id
      LEFT JOIN public.customers c ON c.id = b.customer_id
      LEFT JOIN public.transporters t ON t.id = b.transporter_id
      WHERE bs.id = booking_stop_id
        AND (c.user_id = auth.uid() OR t.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS delivery_events_participants_or_admin ON public.delivery_events;
CREATE POLICY delivery_events_participants_or_admin ON public.delivery_events
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.bookings b
      LEFT JOIN public.customers c ON c.id = b.customer_id
      LEFT JOIN public.transporters t ON t.id = b.transporter_id
      WHERE b.id = booking_id
        AND (c.user_id = auth.uid() OR t.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS proof_of_delivery_participants_or_admin ON public.proof_of_delivery;
CREATE POLICY proof_of_delivery_participants_or_admin ON public.proof_of_delivery
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.booking_stops bs
      JOIN public.bookings b ON b.id = bs.booking_id
      LEFT JOIN public.customers c ON c.id = b.customer_id
      LEFT JOIN public.transporters t ON t.id = b.transporter_id
      WHERE bs.id = booking_stop_id
        AND (c.user_id = auth.uid() OR t.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS incidents_participants_or_admin ON public.incidents;
CREATE POLICY incidents_participants_or_admin ON public.incidents
  FOR ALL USING (
    public.is_admin() OR reported_by = auth.uid() OR EXISTS (
      SELECT 1 FROM public.bookings b
      LEFT JOIN public.customers c ON c.id = b.customer_id
      LEFT JOIN public.transporters t ON t.id = b.transporter_id
      WHERE b.id = booking_id
        AND (c.user_id = auth.uid() OR t.user_id = auth.uid())
    )
  );
