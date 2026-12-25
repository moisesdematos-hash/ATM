-- =============================================================================
-- CargaAO — Migração 0010: Sincronização automática Auth -> public.users
-- Quando um utilizador cria conta no Supabase Auth, cria automaticamente o
-- perfil em public.users e o registo em public.customers ou public.transporters.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role user_role := 'client';
  v_raw_role TEXT := COALESCE(NEW.raw_user_meta_data ->> 'role', 'client');
  v_full_name TEXT := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1));
  v_phone TEXT := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'phone', '')), '');
BEGIN
  IF v_raw_role IN ('client', 'transporter', 'enterprise_admin') THEN
    v_role := v_raw_role::user_role;
  END IF;

  INSERT INTO public.users (id, email, phone, full_name, role, locale)
  VALUES (NEW.id, NEW.email, v_phone, v_full_name, v_role, 'pt-AO')
  ON CONFLICT (id) DO NOTHING;

  IF v_role = 'client' OR v_role = 'enterprise_admin' THEN
    INSERT INTO public.customers (user_id, customer_type, province)
    VALUES (
      NEW.id,
      CASE WHEN v_role = 'enterprise_admin' THEN 'business' ELSE 'individual' END,
      'Luanda'
    );
  ELSIF v_role = 'transporter' THEN
    INSERT INTO public.transporters (user_id, transporter_type, verification, supports_multi_stop)
    VALUES (NEW.id, 'independent', 'pending', TRUE)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
