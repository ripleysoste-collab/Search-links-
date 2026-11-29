-- Search Link · Tráfico -> Contadores reales por minuto, hora, día y mes
-- Ejecutar este script una sola vez en Supabase -> SQL Editor.
-- Requiere haber ejecutado previamente public.servicios, public.servicio_api_keys
-- y public.servicio_limites.

CREATE TABLE IF NOT EXISTS public.servicio_trafico_contadores (
  servicio_id uuid NOT NULL REFERENCES public.servicios(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  window_type text NOT NULL CHECK (window_type IN ('minute', 'hour', 'day', 'month')),
  window_key text NOT NULL,
  requests_count integer NOT NULL DEFAULT 0 CHECK (requests_count >= 0),
  blocked_count integer NOT NULL DEFAULT 0 CHECK (blocked_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (servicio_id, window_type, window_key)
);

CREATE INDEX IF NOT EXISTS idx_servicio_trafico_contadores_user_window
  ON public.servicio_trafico_contadores (user_id, window_type, window_key);

CREATE OR REPLACE FUNCTION public.set_servicio_trafico_contadores_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_servicio_trafico_contadores_updated_at
  ON public.servicio_trafico_contadores;
CREATE TRIGGER trg_servicio_trafico_contadores_updated_at
  BEFORE UPDATE ON public.servicio_trafico_contadores
  FOR EACH ROW
  EXECUTE FUNCTION public.set_servicio_trafico_contadores_updated_at();

-- Seguridad estricta: ningún cliente anónimo puede leer ni alterar contadores.
-- Los usuarios autenticados solo pueden leer sus propias filas; toda escritura ocurre vía RPC atómica.
ALTER TABLE public.servicio_trafico_contadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicio_trafico_contadores FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.servicio_trafico_contadores FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.servicio_trafico_contadores TO authenticated;

DROP POLICY IF EXISTS "servicio_trafico_contadores_select_own"
  ON public.servicio_trafico_contadores;
CREATE POLICY "servicio_trafico_contadores_select_own"
  ON public.servicio_trafico_contadores
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- 1. RPC atómica para validar límites (minuto, hora, día, mes) y sumar tráfico en un solo paso.
--    Usa pg_advisory_xact_lock por cuenta para evitar condiciones de carrera en ráfagas concurrentes.
CREATE OR REPLACE FUNCTION public.consume_service_traffic_by_key_hash(
  p_key_hash text,
  p_enforce_limits boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_now timestamptz := now();
  v_minute_key text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI');
  v_hour_key text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24');
  v_day_key text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD');
  v_month_key text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM');

  v_servicio_id uuid;
  v_user_id uuid;
  v_email text := '';
  v_raw_plan text := '';
  v_plan_tier text := 'free';

  v_plan_monthly integer := 1000;
  v_plan_minute integer := 20;
  v_plan_hour integer := 150;
  v_plan_day integer := 400;

  v_cap_minute integer := 20;
  v_cap_hour integer := 150;
  v_cap_day integer := 400;

  v_rule_minute integer;
  v_rule_hour integer;
  v_rule_day integer;

  v_account_month_used integer := 0;
  v_carried_month_used integer := 0;
  v_service_day_used integer := 0;
  v_service_hour_used integer := 0;
  v_service_minute_used integer := 0;

  v_reject_error text;
BEGIN
  IF coalesce(trim(p_key_hash), '') = '' THEN
    RETURN jsonb_build_object('valid_key', false, 'allowed', true);
  END IF;

  SELECT k.servicio_id, COALESCE(k.user_id, s.user_id)
    INTO v_servicio_id, v_user_id
  FROM public.servicio_api_keys k
  INNER JOIN public.servicios s ON s.id = k.servicio_id
  WHERE k.key_hash = p_key_hash
    AND k.is_active = true
    AND s.is_active = true
  LIMIT 1;

  IF v_servicio_id IS NULL OR v_user_id IS NULL THEN
    RETURN jsonb_build_object('valid_key', false, 'allowed', true);
  END IF;

  -- Serializa peticiones concurrentes de la misma cuenta para evitar fugas sobre el límite
  PERFORM pg_advisory_xact_lock(hashtextextended(v_user_id::text, 77));

  SELECT
    lower(trim(coalesce(u.email, ''))),
    lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', '')))
    INTO v_email, v_raw_plan
  FROM auth.users u
  WHERE u.id = v_user_id
  LIMIT 1;

  IF v_raw_plan IN ('plus_max', 'plus+', 'plus-max', 'plus_mas', 'max', 'pro')
     OR v_email = 'cristiancuerodiaz@gmail.com' THEN
    v_plan_tier := 'plus_max';
    v_plan_monthly := 25000;
    v_plan_minute := 120;
    v_plan_hour := 1500;
    v_plan_day := 5000;
  ELSIF v_raw_plan = 'plus' THEN
    v_plan_tier := 'plus';
    v_plan_monthly := 1000;
    v_plan_minute := 20;
    v_plan_hour := 150;
    v_plan_day := 400;
  ELSE
    v_plan_tier := 'free';
    v_plan_monthly := 1000;
    v_plan_minute := 20;
    v_plan_hour := 150;
    v_plan_day := 400;
  END IF;

  SELECT sl.per_minute_limit, sl.per_hour_limit, sl.daily_limit
    INTO v_rule_minute, v_rule_hour, v_rule_day
  FROM public.servicio_limites sl
  WHERE sl.servicio_id = v_servicio_id
  LIMIT 1;

  v_cap_minute := LEAST(GREATEST(coalesce(v_rule_minute, v_plan_minute), 1), v_plan_minute);
  v_cap_hour := LEAST(GREATEST(coalesce(v_rule_hour, v_plan_hour), 1), v_plan_hour);
  v_cap_day := LEAST(GREATEST(coalesce(v_rule_day, v_plan_day), 1), v_plan_day);

  SELECT COALESCE(SUM(c.requests_count), 0)::integer
    INTO v_account_month_used
  FROM public.servicio_trafico_contadores c
  WHERE c.user_id = v_user_id
    AND c.window_type = 'month'
    AND c.window_key = v_month_key;

  IF v_plan_tier = 'free' AND v_email <> '' AND to_regclass('public.uso_historico_cuentas') IS NOT NULL THEN
    SELECT
      CASE
        WHEN l.free_api_requests_month = v_month_key
          THEN GREATEST(0, coalesce(l.free_api_requests_used, 0))
        ELSE 0
      END
      INTO v_carried_month_used
    FROM public.uso_historico_cuentas l
    WHERE l.email_hash = encode(sha256(convert_to(v_email, 'UTF8')), 'hex')
    LIMIT 1;
    v_account_month_used := v_account_month_used + COALESCE(v_carried_month_used, 0);
  END IF;

  SELECT COALESCE(c.requests_count, 0)::integer
    INTO v_service_day_used
  FROM public.servicio_trafico_contadores c
  WHERE c.servicio_id = v_servicio_id
    AND c.window_type = 'day'
    AND c.window_key = v_day_key;

  SELECT COALESCE(c.requests_count, 0)::integer
    INTO v_service_hour_used
  FROM public.servicio_trafico_contadores c
  WHERE c.servicio_id = v_servicio_id
    AND c.window_type = 'hour'
    AND c.window_key = v_hour_key;

  SELECT COALESCE(c.requests_count, 0)::integer
    INTO v_service_minute_used
  FROM public.servicio_trafico_contadores c
  WHERE c.servicio_id = v_servicio_id
    AND c.window_type = 'minute'
    AND c.window_key = v_minute_key;

  v_service_day_used := COALESCE(v_service_day_used, 0);
  v_service_hour_used := COALESCE(v_service_hour_used, 0);
  v_service_minute_used := COALESCE(v_service_minute_used, 0);

  IF coalesce(p_enforce_limits, true) THEN
    IF v_account_month_used >= v_plan_monthly THEN
      v_reject_error := format(
        'Límite mensual alcanzado: tu plan incluye hasta %s peticiones API por mes.',
        v_plan_monthly
      );
    ELSIF v_service_day_used >= v_cap_day THEN
      v_reject_error := format('Límite diario alcanzado (%s peticiones/día).', v_cap_day);
    ELSIF v_service_hour_used >= v_cap_hour THEN
      v_reject_error := format('Límite por hora alcanzado (%s peticiones/h).', v_cap_hour);
    ELSIF v_service_minute_used >= v_cap_minute THEN
      v_reject_error := format('Límite por minuto alcanzado (%s peticiones/min).', v_cap_minute);
    END IF;

    IF v_reject_error IS NOT NULL THEN
      INSERT INTO public.servicio_trafico_contadores (
        servicio_id, user_id, window_type, window_key, requests_count, blocked_count
      )
      VALUES
        (v_servicio_id, v_user_id, 'minute', v_minute_key, 0, 1),
        (v_servicio_id, v_user_id, 'hour', v_hour_key, 0, 1),
        (v_servicio_id, v_user_id, 'day', v_day_key, 0, 1),
        (v_servicio_id, v_user_id, 'month', v_month_key, 0, 1)
      ON CONFLICT (servicio_id, window_type, window_key) DO UPDATE
        SET blocked_count = public.servicio_trafico_contadores.blocked_count + 1;

      RETURN jsonb_build_object(
        'valid_key', true,
        'allowed', false,
        'status', 429,
        'error', v_reject_error,
        'servicio_id', v_servicio_id,
        'plan_tier', v_plan_tier,
        'used_minute', v_service_minute_used,
        'used_hour', v_service_hour_used,
        'used_day', v_service_day_used,
        'used_month', v_account_month_used,
        'limit_month', v_plan_monthly
      );
    END IF;
  END IF;

  INSERT INTO public.servicio_trafico_contadores (
    servicio_id, user_id, window_type, window_key, requests_count, blocked_count
  )
  VALUES
    (v_servicio_id, v_user_id, 'minute', v_minute_key, 1, 0),
    (v_servicio_id, v_user_id, 'hour', v_hour_key, 1, 0),
    (v_servicio_id, v_user_id, 'day', v_day_key, 1, 0),
    (v_servicio_id, v_user_id, 'month', v_month_key, 1, 0)
  ON CONFLICT (servicio_id, window_type, window_key) DO UPDATE
    SET requests_count = public.servicio_trafico_contadores.requests_count + 1;

  RETURN jsonb_build_object(
    'valid_key', true,
    'allowed', true,
    'servicio_id', v_servicio_id,
    'plan_tier', v_plan_tier,
    'used_minute', v_service_minute_used + 1,
    'used_hour', v_service_hour_used + 1,
    'used_day', v_service_day_used + 1,
    'used_month', v_account_month_used + 1,
    'limit_month', v_plan_monthly
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_service_traffic_by_key_hash(text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consume_service_traffic_by_key_hash(text, boolean) TO anon, authenticated;

-- 2. RPC para que el panel autenticado lea las métricas reales (En total, Por hora, En el día, Mes).
CREATE OR REPLACE FUNCTION public.get_service_traffic_metrics(p_servicio_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  v_now timestamptz := now();
  v_hour_key text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24');
  v_day_key text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD');
  v_month_key text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM');

  v_exists boolean := false;
  v_total_keys integer := 0;
  v_total_counters integer := 0;
  v_hourly integer := 0;
  v_daily integer := 0;
  v_monthly_service integer := 0;
  v_account_monthly integer := 0;
  v_has_month_counter boolean := false;
  v_carried_month integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.servicios s
    WHERE s.id = p_servicio_id
      AND s.user_id = v_uid
  ) INTO v_exists;

  IF NOT v_exists THEN
    RAISE EXCEPTION 'Servicio no encontrado';
  END IF;

  SELECT COALESCE(SUM(GREATEST(k.requests_count, 0)), 0)::integer
    INTO v_total_keys
  FROM public.servicio_api_keys k
  WHERE k.servicio_id = p_servicio_id
    AND k.user_id = v_uid;

  SELECT COALESCE(SUM(c.requests_count), 0)::integer
    INTO v_total_counters
  FROM public.servicio_trafico_contadores c
  WHERE c.servicio_id = p_servicio_id
    AND c.user_id = v_uid
    AND c.window_type = 'month';

  SELECT COALESCE(c.requests_count, 0)::integer
    INTO v_hourly
  FROM public.servicio_trafico_contadores c
  WHERE c.servicio_id = p_servicio_id
    AND c.user_id = v_uid
    AND c.window_type = 'hour'
    AND c.window_key = v_hour_key;

  SELECT COALESCE(c.requests_count, 0)::integer
    INTO v_daily
  FROM public.servicio_trafico_contadores c
  WHERE c.servicio_id = p_servicio_id
    AND c.user_id = v_uid
    AND c.window_type = 'day'
    AND c.window_key = v_day_key;

  SELECT COALESCE(c.requests_count, 0)::integer
    INTO v_monthly_service
  FROM public.servicio_trafico_contadores c
  WHERE c.servicio_id = p_servicio_id
    AND c.user_id = v_uid
    AND c.window_type = 'month'
    AND c.window_key = v_month_key;

  SELECT
    COALESCE(SUM(c.requests_count), 0)::integer,
    COUNT(*) > 0
    INTO v_account_monthly, v_has_month_counter
  FROM public.servicio_trafico_contadores c
  WHERE c.user_id = v_uid
    AND c.window_type = 'month'
    AND c.window_key = v_month_key;

  IF v_email <> '' AND v_email <> 'cristiancuerodiaz@gmail.com' AND to_regclass('public.uso_historico_cuentas') IS NOT NULL THEN
    PERFORM 1
    FROM auth.users u
    WHERE u.id = v_uid
      AND lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', '')))
          IN ('plus', 'plus_max', 'plus+', 'plus-max', 'plus_mas', 'max', 'pro');

    IF NOT FOUND THEN
      SELECT
        CASE
          WHEN l.free_api_requests_month = v_month_key
            THEN GREATEST(0, coalesce(l.free_api_requests_used, 0))
          ELSE 0
        END
        INTO v_carried_month
      FROM public.uso_historico_cuentas l
      WHERE l.email_hash = encode(sha256(convert_to(v_email, 'UTF8')), 'hex')
      LIMIT 1;
      v_account_monthly := v_account_monthly + COALESCE(v_carried_month, 0);
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'servicio_id', p_servicio_id,
    'total_requests', GREATEST(COALESCE(v_total_keys, 0), COALESCE(v_total_counters, 0)),
    'hourly_requests', COALESCE(v_hourly, 0),
    'daily_requests', COALESCE(v_daily, 0),
    'monthly_service_requests', COALESCE(v_monthly_service, 0),
    'account_monthly_requests', COALESCE(v_account_monthly, 0),
    'has_month_counter', COALESCE(v_has_month_counter, false),
    'hour_key', v_hour_key,
    'day_key', v_day_key,
    'month_key', v_month_key
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_service_traffic_metrics(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_service_traffic_metrics(uuid) TO authenticated;
