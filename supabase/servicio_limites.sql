-- Search Link · Tráfico -> Limitar + Seguridad rápida
-- Ejecutar este script en Supabase -> SQL Editor.
-- Guarda por cada servicio sus límites personalizados (minuto, hora, día),
-- el bloqueo anti-ráfagas y la clave secreta automática para Seguridad rápida por POST.

CREATE TABLE IF NOT EXISTS public.servicio_limites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  servicio_id uuid NOT NULL UNIQUE REFERENCES public.servicios(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  per_minute_limit integer NOT NULL CHECK (per_minute_limit >= 1),
  per_hour_limit integer NOT NULL CHECK (per_hour_limit >= 1),
  daily_limit integer NOT NULL CHECK (daily_limit >= 1),
  anti_burst_enabled boolean NOT NULL DEFAULT false,
  quick_security_secret text NOT NULL DEFAULT (
    'sl_core_' || substr(
      replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
      1,
      38
    )
  ),
  quick_security_enabled boolean NOT NULL DEFAULT false,
  is_suspended boolean NOT NULL DEFAULT false,
  suspended_until timestamptz NULL,
  suspend_message text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.servicio_limites
  ADD COLUMN IF NOT EXISTS anti_burst_enabled boolean NOT NULL DEFAULT false;

ALTER TABLE public.servicio_limites
  ADD COLUMN IF NOT EXISTS quick_security_secret text;

ALTER TABLE public.servicio_limites
  ADD COLUMN IF NOT EXISTS quick_security_enabled boolean NOT NULL DEFAULT false;

ALTER TABLE public.servicio_limites
  ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false;

ALTER TABLE public.servicio_limites
  ADD COLUMN IF NOT EXISTS suspended_until timestamptz NULL;

ALTER TABLE public.servicio_limites
  ADD COLUMN IF NOT EXISTS suspend_message text NOT NULL DEFAULT '';

UPDATE public.servicio_limites
SET quick_security_secret = (
  'sl_core_' || substr(
    replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
    1,
    38
  )
)
WHERE quick_security_secret IS NULL
   OR char_length(trim(quick_security_secret)) = 0;

ALTER TABLE public.servicio_limites
  ALTER COLUMN quick_security_secret SET DEFAULT (
    'sl_core_' || substr(
      replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
      1,
      38
    )
  );

ALTER TABLE public.servicio_limites
  ALTER COLUMN quick_security_secret SET NOT NULL;

ALTER TABLE public.servicio_limites
  DROP COLUMN IF EXISTS allowed_origins;

CREATE INDEX IF NOT EXISTS idx_servicio_limites_user_id
  ON public.servicio_limites (user_id);

CREATE OR REPLACE FUNCTION public.set_servicio_limites_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_servicio_limites_updated_at ON public.servicio_limites;
CREATE TRIGGER trg_servicio_limites_updated_at
  BEFORE UPDATE ON public.servicio_limites
  FOR EACH ROW
  EXECUTE FUNCTION public.set_servicio_limites_updated_at();

-- Seguridad estricta: ningún visitante anónimo puede consultar ni modificar esta tabla directamente.
ALTER TABLE public.servicio_limites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicio_limites FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.servicio_limites FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.servicio_limites TO authenticated;

DROP POLICY IF EXISTS "servicio_limites_select_own" ON public.servicio_limites;
CREATE POLICY "servicio_limites_select_own"
  ON public.servicio_limites
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "servicio_limites_insert_own" ON public.servicio_limites;
CREATE POLICY "servicio_limites_insert_own"
  ON public.servicio_limites
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1
      FROM public.servicios s
      WHERE s.id = servicio_id
        AND s.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "servicio_limites_update_own" ON public.servicio_limites;
CREATE POLICY "servicio_limites_update_own"
  ON public.servicio_limites
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1
      FROM public.servicios s
      WHERE s.id = servicio_id
        AND s.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "servicio_limites_delete_own" ON public.servicio_limites;
CREATE POLICY "servicio_limites_delete_own"
  ON public.servicio_limites
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Resuelve autoritativamente el plan real de una cuenta desde auth.users (app_metadata primero).
CREATE OR REPLACE FUNCTION public.resolve_user_plan_tier(p_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT
    CASE
      WHEN lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', '')))
        IN ('pro_max', 'pro+', 'pro-max', 'pro_mas')
        THEN 'pro_max'
      WHEN lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', '')))
        = 'pro'
        THEN 'pro'
      WHEN lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', '')))
        IN ('plus_max', 'plus+', 'plus-max', 'plus_mas', 'max')
        THEN 'plus_max'
      WHEN lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', '')))
        = 'plus'
        THEN 'plus'
      WHEN lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', '')))
        IN ('free', 'gratuito')
        THEN 'free'
      ELSE 'free'
    END
  FROM auth.users u
  WHERE u.id = p_user_id
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.resolve_user_plan_tier(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_user_plan_tier(uuid) TO service_role;

-- RPC segura para que /api/v1/* cargue en el servidor los límites normalizados al plan vigente,
-- clave secreta de Seguridad rápida, bloqueo anti-ráfagas y plan del dueño sin exponer correos ni PII.
CREATE OR REPLACE FUNCTION public.get_service_traffic_limits_by_key_hash(p_key_hash text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_servicio_id uuid;
  v_owner_id uuid;
  v_has_rule boolean := false;
  v_rule_min integer;
  v_rule_hour integer;
  v_rule_day integer;
  v_anti_burst boolean := false;
  v_quick_secret text := '';
  v_quick_enabled boolean := false;
  v_is_suspended boolean := false;
  v_suspended_until timestamptz;
  v_suspend_message text := '';
  v_updated_at timestamptz;

  v_tier text := 'free';
  v_plan_min integer := 20;
  v_plan_hour integer := 150;
  v_plan_day integer := 400;
  v_eff_min integer := NULL;
  v_eff_hour integer := NULL;
  v_eff_day integer := NULL;
BEGIN
  SELECT
    s.id,
    COALESCE(k.user_id, s.user_id),
    (sl.id IS NOT NULL),
    sl.per_minute_limit,
    sl.per_hour_limit,
    sl.daily_limit,
    COALESCE(sl.anti_burst_enabled, false),
    COALESCE(sl.quick_security_secret, ''),
    COALESCE(sl.quick_security_enabled, false),
    (
      COALESCE(sl.is_suspended, false)
      AND (sl.suspended_until IS NULL OR sl.suspended_until > now())
    ),
    CASE
      WHEN COALESCE(sl.is_suspended, false) AND sl.suspended_until > now()
        THEN sl.suspended_until
      ELSE NULL
    END,
    CASE
      WHEN COALESCE(sl.is_suspended, false)
        AND (sl.suspended_until IS NULL OR sl.suspended_until > now())
        THEN COALESCE(sl.suspend_message, '')
      ELSE ''
    END,
    sl.updated_at
  INTO
    v_servicio_id,
    v_owner_id,
    v_has_rule,
    v_rule_min,
    v_rule_hour,
    v_rule_day,
    v_anti_burst,
    v_quick_secret,
    v_quick_enabled,
    v_is_suspended,
    v_suspended_until,
    v_suspend_message,
    v_updated_at
  FROM public.servicio_api_keys k
  INNER JOIN public.servicios s ON s.id = k.servicio_id
  LEFT JOIN public.servicio_limites sl ON sl.servicio_id = s.id
  WHERE k.key_hash = p_key_hash
    AND k.is_active = true
    AND s.is_active = true
  LIMIT 1;

  IF v_servicio_id IS NULL THEN
    RETURN NULL;
  END IF;

  v_tier := coalesce(public.resolve_user_plan_tier(v_owner_id), 'free');

  IF v_tier = 'pro_max' THEN
    v_plan_min := 300;
    v_plan_hour := 6000;
    v_plan_day := 25000;
  ELSIF v_tier = 'pro' THEN
    v_plan_min := 200;
    v_plan_hour := 3000;
    v_plan_day := 12000;
  ELSIF v_tier = 'plus_max' THEN
    v_plan_min := 120;
    v_plan_hour := 1500;
    v_plan_day := 5000;
  ELSIF v_tier = 'plus' THEN
    v_plan_min := 60;
    v_plan_hour := 600;
    v_plan_day := 2000;
  ELSE
    v_tier := 'free';
    v_plan_min := 20;
    v_plan_hour := 150;
    v_plan_day := 400;
  END IF;

  IF v_has_rule THEN
    IF (v_tier <> 'free' AND v_rule_min = 20 AND v_rule_hour = 150 AND v_rule_day = 400)
       OR (v_tier IN ('plus_max', 'pro', 'pro_max') AND v_rule_min = 60 AND v_rule_hour = 600 AND v_rule_day = 2000)
       OR (v_tier IN ('pro', 'pro_max') AND v_rule_min = 120 AND v_rule_hour = 1500 AND v_rule_day = 5000)
       OR (v_tier = 'pro_max' AND v_rule_min = 200 AND v_rule_hour = 3000 AND v_rule_day = 12000) THEN
      v_eff_min := v_plan_min;
      v_eff_hour := v_plan_hour;
      v_eff_day := v_plan_day;
    ELSE
      v_eff_min := LEAST(GREATEST(coalesce(v_rule_min, v_plan_min), 1), v_plan_min);
      v_eff_hour := LEAST(GREATEST(coalesce(v_rule_hour, v_plan_hour), 1), v_plan_hour);
      v_eff_day := LEAST(GREATEST(coalesce(v_rule_day, v_plan_day), 1), v_plan_day);
    END IF;
  END IF;

  IF v_tier = 'free' THEN
    v_anti_burst := true;
    v_quick_enabled := false;
    v_quick_secret := '';
  END IF;

  RETURN jsonb_build_object(
    'servicio_id', v_servicio_id,
    'has_rule', v_has_rule,
    'per_minute_limit', v_eff_min,
    'per_hour_limit', v_eff_hour,
    'daily_limit', v_eff_day,
    'anti_burst_enabled', v_anti_burst,
    'quick_security_secret', v_quick_secret,
    'quick_security_enabled', v_quick_enabled,
    'is_suspended', v_is_suspended,
    'suspended_until', v_suspended_until,
    'suspend_message', v_suspend_message,
    'updated_at', v_updated_at,
    'plan_tier', v_tier
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_service_traffic_limits_by_key_hash(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_service_traffic_limits_by_key_hash(text) TO service_role;

-- Activa automáticamente Seguridad rápida en el instante en que entra la primera petición válida con X-SearchLink-Signature
-- (solo si el propietario tiene un plan de pago activo; en Free retorna false sin modificar reglas).
CREATE OR REPLACE FUNCTION public.arm_service_quick_security_by_key_hash(p_key_hash text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_servicio_id uuid;
  v_user_id uuid;
  v_tier text;
BEGIN
  SELECT s.id, COALESCE(k.user_id, s.user_id)
  INTO v_servicio_id, v_user_id
  FROM public.servicio_api_keys k
  INNER JOIN public.servicios s ON s.id = k.servicio_id
  WHERE k.key_hash = p_key_hash
    AND k.is_active = true
    AND s.is_active = true
  LIMIT 1;

  IF v_servicio_id IS NULL OR v_user_id IS NULL THEN
    RETURN false;
  END IF;

  v_tier := coalesce(public.resolve_user_plan_tier(v_user_id), 'free');
  IF v_tier = 'free' THEN
    RETURN false;
  END IF;

  UPDATE public.servicio_limites
  SET quick_security_enabled = true
  WHERE servicio_id = v_servicio_id
    AND quick_security_enabled = false;

  IF NOT FOUND THEN
    INSERT INTO public.servicio_limites (
      servicio_id,
      user_id,
      per_minute_limit,
      per_hour_limit,
      daily_limit,
      anti_burst_enabled,
      quick_security_enabled
    )
    VALUES (
      v_servicio_id,
      v_user_id,
      CASE v_tier WHEN 'pro_max' THEN 300 WHEN 'pro' THEN 200 WHEN 'plus_max' THEN 120 ELSE 60 END,
      CASE v_tier WHEN 'pro_max' THEN 6000 WHEN 'pro' THEN 3000 WHEN 'plus_max' THEN 1500 ELSE 600 END,
      CASE v_tier WHEN 'pro_max' THEN 25000 WHEN 'pro' THEN 12000 WHEN 'plus_max' THEN 5000 ELSE 2000 END,
      false,
      true
    )
    ON CONFLICT (servicio_id) DO UPDATE
      SET quick_security_enabled = true;
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.arm_service_quick_security_by_key_hash(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.arm_service_quick_security_by_key_hash(text) TO service_role;

-- Trigger BEFORE INSERT OR UPDATE en public.servicio_limites para impedir límites superiores al plan.
CREATE OR REPLACE FUNCTION public.enforce_servicio_limites_plan_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_tier text := coalesce(public.resolve_user_plan_tier(NEW.user_id), 'free');
BEGIN
  IF v_tier = 'pro_max' THEN
    NEW.per_minute_limit := LEAST(GREATEST(coalesce(NEW.per_minute_limit, 300), 1), 300);
    NEW.per_hour_limit := LEAST(GREATEST(coalesce(NEW.per_hour_limit, 6000), 1), 6000);
    NEW.daily_limit := LEAST(GREATEST(coalesce(NEW.daily_limit, 25000), 1), 25000);
  ELSIF v_tier = 'pro' THEN
    NEW.per_minute_limit := LEAST(GREATEST(coalesce(NEW.per_minute_limit, 200), 1), 200);
    NEW.per_hour_limit := LEAST(GREATEST(coalesce(NEW.per_hour_limit, 3000), 1), 3000);
    NEW.daily_limit := LEAST(GREATEST(coalesce(NEW.daily_limit, 12000), 1), 12000);
  ELSIF v_tier = 'plus_max' THEN
    NEW.per_minute_limit := LEAST(GREATEST(coalesce(NEW.per_minute_limit, 120), 1), 120);
    NEW.per_hour_limit := LEAST(GREATEST(coalesce(NEW.per_hour_limit, 1500), 1), 1500);
    NEW.daily_limit := LEAST(GREATEST(coalesce(NEW.daily_limit, 5000), 1), 5000);
  ELSIF v_tier = 'plus' THEN
    NEW.per_minute_limit := LEAST(GREATEST(coalesce(NEW.per_minute_limit, 60), 1), 60);
    NEW.per_hour_limit := LEAST(GREATEST(coalesce(NEW.per_hour_limit, 600), 1), 600);
    NEW.daily_limit := LEAST(GREATEST(coalesce(NEW.daily_limit, 2000), 1), 2000);
  ELSE
    NEW.per_minute_limit := LEAST(GREATEST(coalesce(NEW.per_minute_limit, 20), 1), 20);
    NEW.per_hour_limit := LEAST(GREATEST(coalesce(NEW.per_hour_limit, 150), 1), 150);
    NEW.daily_limit := LEAST(GREATEST(coalesce(NEW.daily_limit, 400), 1), 400);
    NEW.anti_burst_enabled := true;
    NEW.quick_security_enabled := false;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_servicio_limites_plan_rules ON public.servicio_limites;
CREATE TRIGGER trg_enforce_servicio_limites_plan_rules
  BEFORE INSERT OR UPDATE ON public.servicio_limites
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_servicio_limites_plan_rules();

-- RPC administrativa para sincronizar filas existentes de servicio_limites cuando la cuenta sube o baja de plan.
CREATE OR REPLACE FUNCTION public.sync_user_servicio_limites_for_plan(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_tier text;
  v_plan_min integer := 20;
  v_plan_hour integer := 150;
  v_plan_day integer := 400;
  v_updated integer := 0;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN 0;
  END IF;

  v_tier := coalesce(public.resolve_user_plan_tier(p_user_id), 'free');

  IF v_tier = 'pro_max' THEN
    v_plan_min := 300;
    v_plan_hour := 6000;
    v_plan_day := 25000;
  ELSIF v_tier = 'pro' THEN
    v_plan_min := 200;
    v_plan_hour := 3000;
    v_plan_day := 12000;
  ELSIF v_tier = 'plus_max' THEN
    v_plan_min := 120;
    v_plan_hour := 1500;
    v_plan_day := 5000;
  ELSIF v_tier = 'plus' THEN
    v_plan_min := 60;
    v_plan_hour := 600;
    v_plan_day := 2000;
  END IF;

  -- El trigger BEFORE UPDATE trg_enforce_servicio_limites_plan_rules aplica también
  -- el clamping a la baja y anti_burst / quick_security en Free.
  UPDATE public.servicio_limites sl
  SET
    per_minute_limit = CASE
      WHEN (v_tier <> 'free' AND sl.per_minute_limit = 20 AND sl.per_hour_limit = 150 AND sl.daily_limit = 400)
        OR (v_tier IN ('plus_max', 'pro', 'pro_max') AND sl.per_minute_limit = 60 AND sl.per_hour_limit = 600 AND sl.daily_limit = 2000)
        OR (v_tier IN ('pro', 'pro_max') AND sl.per_minute_limit = 120 AND sl.per_hour_limit = 1500 AND sl.daily_limit = 5000)
        OR (v_tier = 'pro_max' AND sl.per_minute_limit = 200 AND sl.per_hour_limit = 3000 AND sl.daily_limit = 12000)
      THEN v_plan_min
      ELSE sl.per_minute_limit
    END,
    per_hour_limit = CASE
      WHEN (v_tier <> 'free' AND sl.per_minute_limit = 20 AND sl.per_hour_limit = 150 AND sl.daily_limit = 400)
        OR (v_tier IN ('plus_max', 'pro', 'pro_max') AND sl.per_minute_limit = 60 AND sl.per_hour_limit = 600 AND sl.daily_limit = 2000)
        OR (v_tier IN ('pro', 'pro_max') AND sl.per_minute_limit = 120 AND sl.per_hour_limit = 1500 AND sl.daily_limit = 5000)
        OR (v_tier = 'pro_max' AND sl.per_minute_limit = 200 AND sl.per_hour_limit = 3000 AND sl.daily_limit = 12000)
      THEN v_plan_hour
      ELSE sl.per_hour_limit
    END,
    daily_limit = CASE
      WHEN (v_tier <> 'free' AND sl.per_minute_limit = 20 AND sl.per_hour_limit = 150 AND sl.daily_limit = 400)
        OR (v_tier IN ('plus_max', 'pro', 'pro_max') AND sl.per_minute_limit = 60 AND sl.per_hour_limit = 600 AND sl.daily_limit = 2000)
        OR (v_tier IN ('pro', 'pro_max') AND sl.per_minute_limit = 120 AND sl.per_hour_limit = 1500 AND sl.daily_limit = 5000)
        OR (v_tier = 'pro_max' AND sl.per_minute_limit = 200 AND sl.per_hour_limit = 3000 AND sl.daily_limit = 12000)
      THEN v_plan_day
      ELSE sl.daily_limit
    END
  WHERE sl.user_id = p_user_id;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_user_servicio_limites_for_plan(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_user_servicio_limites_for_plan(uuid) TO service_role;

-- Trigger BEFORE INSERT OR UPDATE en public.servicios para hacer cumplir el máximo de servicios e imágenes del plan.
-- Opción A: si la cuenta bajó de plan y supera el límite, permite actualizar, renombrar, editar imágenes existentes o borrar,
-- bloqueando únicamente crear servicios nuevos o aumentar item_count por encima del tope vigente.
CREATE OR REPLACE FUNCTION public.enforce_servicios_plan_quota()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_tier text := coalesce(public.resolve_user_plan_tier(NEW.user_id), 'free');
  v_max_services integer := 3;
  v_max_images integer := 20;
  v_existing_services integer := 0;
  v_other_services_images integer := 0;
  v_carried_free integer := 0;
  v_email text := '';
BEGIN
  IF v_tier = 'pro_max' THEN
    v_max_services := 50;
    v_max_images := 600;
  ELSIF v_tier = 'pro' THEN
    v_max_services := 20;
    v_max_images := 350;
  ELSIF v_tier = 'plus_max' THEN
    v_max_services := 10;
    v_max_images := 160;
  ELSIF v_tier = 'plus' THEN
    v_max_services := 5;
    v_max_images := 80;
  END IF;

  IF TG_OP = 'INSERT' THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 101));
    SELECT COUNT(*)::integer
      INTO v_existing_services
    FROM public.servicios s
    WHERE s.user_id = NEW.user_id;

    IF v_existing_services >= v_max_services THEN
      RAISE EXCEPTION 'Límite de servicios alcanzado para tu plan (% máx.).', v_max_services;
    END IF;
  END IF;

  IF TG_OP = 'INSERT' OR COALESCE(NEW.item_count, 0) > COALESCE(OLD.item_count, 0) THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 102));

    SELECT COALESCE(SUM(GREATEST(s.item_count, 0)), 0)::integer
      INTO v_other_services_images
    FROM public.servicios s
    WHERE s.user_id = NEW.user_id
      AND s.id IS DISTINCT FROM NEW.id;

    IF v_tier = 'free' AND to_regclass('public.uso_historico_cuentas') IS NOT NULL THEN
      SELECT lower(trim(coalesce(u.email, '')))
        INTO v_email
      FROM auth.users u
      WHERE u.id = NEW.user_id
      LIMIT 1;

      IF v_email <> '' THEN
        SELECT COALESCE(MAX(l.free_images_used), 0)::integer
          INTO v_carried_free
        FROM public.uso_historico_cuentas l
        WHERE l.email_hash = encode(sha256(convert_to(v_email, 'UTF8')), 'hex');
      END IF;
    END IF;

    IF (v_other_services_images + GREATEST(COALESCE(NEW.item_count, 0), 0) + v_carried_free) > v_max_images THEN
      RAISE EXCEPTION 'Límite de imágenes alcanzado para tu plan (% máx.).', v_max_images;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_servicios_plan_quota ON public.servicios;
CREATE TRIGGER trg_enforce_servicios_plan_quota
  BEFORE INSERT OR UPDATE ON public.servicios
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_servicios_plan_quota();

-- Trigger BEFORE INSERT en public.servicio_productos para hacer cumplir el máximo de imágenes activas del plan.
-- Opción A: solo restringe INSERT de nuevos productos; UPDATE (edición de imagen existente) y DELETE siguen permitidos.
CREATE OR REPLACE FUNCTION public.enforce_servicio_productos_plan_quota()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_owner_id uuid := NEW.user_id;
  v_tier text;
  v_max_images integer := 20;
  v_existing_products integer := 0;
  v_carried_free integer := 0;
  v_email text := '';
BEGIN
  IF v_owner_id IS NULL AND NEW.servicio_id IS NOT NULL THEN
    SELECT s.user_id INTO v_owner_id
    FROM public.servicios s
    WHERE s.id = NEW.servicio_id
    LIMIT 1;
  END IF;

  IF v_owner_id IS NULL THEN
    RETURN NEW;
  END IF;

  v_tier := coalesce(public.resolve_user_plan_tier(v_owner_id), 'free');
  IF v_tier = 'pro_max' THEN
    v_max_images := 600;
  ELSIF v_tier = 'pro' THEN
    v_max_images := 350;
  ELSIF v_tier = 'plus_max' THEN
    v_max_images := 160;
  ELSIF v_tier = 'plus' THEN
    v_max_images := 80;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_owner_id::text, 102));
  SELECT COUNT(*)::integer
    INTO v_existing_products
  FROM public.servicio_productos p
  WHERE p.user_id = v_owner_id;

  IF v_tier = 'free' AND to_regclass('public.uso_historico_cuentas') IS NOT NULL THEN
    SELECT lower(trim(coalesce(u.email, '')))
      INTO v_email
    FROM auth.users u
    WHERE u.id = v_owner_id
    LIMIT 1;

    IF v_email <> '' THEN
      SELECT COALESCE(MAX(l.free_images_used), 0)::integer
        INTO v_carried_free
      FROM public.uso_historico_cuentas l
      WHERE l.email_hash = encode(sha256(convert_to(v_email, 'UTF8')), 'hex');
    END IF;
  END IF;

  IF (v_existing_products + v_carried_free) >= v_max_images THEN
    RAISE EXCEPTION 'Límite de imágenes alcanzado para tu plan (% máx.).', v_max_images;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_servicio_productos_plan_quota ON public.servicio_productos;
CREATE TRIGGER trg_enforce_servicio_productos_plan_quota
  BEFORE INSERT ON public.servicio_productos
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_servicio_productos_plan_quota();

-- RPC segura para resolver desde el navegador si un endpoint (/api/v1/services/:slug)
-- está autorizado para el dueño o API Key (200), suspendido (503) o no disponible (404 uniforme sin revelar si existe).
CREATE OR REPLACE FUNCTION public.resolve_browser_service_access(
  p_slug text,
  p_key_hash text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_slug text := lower(trim(coalesce(p_slug, '')));
  v_clean_hash text := trim(coalesce(p_key_hash, ''));
  v_uid uuid := auth.uid();
  v_service public.servicios%ROWTYPE;
  v_is_owner boolean := false;
  v_has_valid_key boolean := false;
  v_is_suspended boolean := false;
  v_suspend_message text := '';
BEGIN
  IF v_clean_slug = '' THEN
    RETURN jsonb_build_object(
      'exists', false,
      'has_access', false,
      'is_suspended', false,
      'status', 404
    );
  END IF;

  SELECT s.*
  INTO v_service
  FROM public.servicios s
  WHERE lower(trim(s.public_slug)) = v_clean_slug
  LIMIT 1;

  IF v_service.id IS NULL THEN
    RETURN jsonb_build_object(
      'exists', false,
      'has_access', false,
      'is_suspended', false,
      'status', 404
    );
  END IF;

  v_is_owner := (v_uid IS NOT NULL AND v_service.user_id = v_uid);

  IF v_clean_hash <> '' THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.servicio_api_keys k
      WHERE k.servicio_id = v_service.id
        AND k.key_hash = v_clean_hash
        AND k.is_active = true
    ) INTO v_has_valid_key;
  END IF;

  IF NOT (v_is_owner OR v_has_valid_key) THEN
    RETURN jsonb_build_object(
      'exists', false,
      'has_access', false,
      'is_suspended', false,
      'status', 404
    );
  END IF;

  SELECT
    (
      COALESCE(sl.is_suspended, false)
      AND (sl.suspended_until IS NULL OR sl.suspended_until > now())
    ),
    CASE
      WHEN COALESCE(sl.is_suspended, false)
        AND (sl.suspended_until IS NULL OR sl.suspended_until > now())
        THEN COALESCE(sl.suspend_message, '')
      ELSE ''
    END
  INTO v_is_suspended, v_suspend_message
  FROM public.servicio_limites sl
  WHERE sl.servicio_id = v_service.id
  LIMIT 1;

  v_is_suspended := COALESCE(v_is_suspended, false) OR (NOT COALESCE(v_service.is_active, true));
  v_suspend_message := COALESCE(v_suspend_message, '');

  IF v_is_suspended THEN
    RETURN jsonb_build_object(
      'exists', true,
      'has_access', true,
      'is_owner', v_is_owner,
      'has_valid_key', v_has_valid_key,
      'is_suspended', true,
      'suspend_message', v_suspend_message,
      'status', 503
    );
  END IF;

  RETURN jsonb_build_object(
    'exists', true,
    'has_access', true,
    'is_owner', v_is_owner,
    'has_valid_key', v_has_valid_key,
    'is_suspended', false,
    'service_id', v_service.id,
    'service_slug', v_service.public_slug,
    'service_name', v_service.nombre,
    'status', 200
  );
END;
$$;

REVOKE ALL ON FUNCTION public.resolve_browser_service_access(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_browser_service_access(text, text) TO authenticated, service_role;
