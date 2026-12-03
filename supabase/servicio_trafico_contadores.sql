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

-- Estado persistente y atómico del Bloqueo anti-ráfagas (3 capas) compartido entre instancias.
-- Sin acceso directo desde clientes anon/authenticated; solo lectura/escritura vía RPC SECURITY DEFINER.
CREATE TABLE IF NOT EXISTS public.servicio_rafagas_estado (
  servicio_id uuid PRIMARY KEY REFERENCES public.servicios(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  burst_timestamps timestamptz[] NOT NULL DEFAULT '{}'::timestamptz[],
  recent_signatures jsonb NOT NULL DEFAULT '[]'::jsonb,
  strike_timestamps timestamptz[] NOT NULL DEFAULT '{}'::timestamptz[],
  cooldown_until timestamptz NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.servicio_rafagas_estado ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicio_rafagas_estado FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.servicio_rafagas_estado FROM PUBLIC, anon, authenticated;

-- 1. RPC atómica para validar anti-ráfagas + límites (minuto, hora, día, mes) y sumar tráfico en un solo paso.
--    Usa pg_advisory_xact_lock por cuenta para evitar condiciones de carrera en ráfagas simultáneas.
DROP FUNCTION IF EXISTS public.consume_service_traffic_by_key_hash(text, boolean);
CREATE OR REPLACE FUNCTION public.consume_service_traffic_by_key_hash(
  p_key_hash text,
  p_enforce_limits boolean DEFAULT true,
  p_query_signature text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_now timestamptz := now();
  v_minute_key text;
  v_hour_key text;
  v_day_key text;
  v_month_key text;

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
  v_anti_burst_enabled boolean := false;
  v_is_suspended boolean := false;
  v_suspended_until timestamptz;
  v_suspend_message text := '';

  v_burst_max_1s integer := 8;
  v_burst_max_3s integer := 12;
  v_identical_max_5s integer := 5;
  v_cooldown_seconds integer := 30;
  v_query_sig text := lower(trim(coalesce(p_query_signature, '')));

  v_burst_raw timestamptz[];
  v_sig_raw jsonb;
  v_strikes_raw timestamptz[];
  v_cooldown_until timestamptz;

  v_burst_recent timestamptz[] := '{}'::timestamptz[];
  v_sig_recent jsonb := '[]'::jsonb;
  v_strikes_recent timestamptz[] := '{}'::timestamptz[];
  v_in_last_1s integer := 0;
  v_in_last_3s integer := 0;
  v_identical_5s integer := 0;

  v_account_month_used integer := 0;
  v_carried_month_used integer := 0;
  v_service_day_used integer := 0;
  v_service_hour_used integer := 0;
  v_service_minute_used integer := 0;

  v_reject_error text;
  v_retry_after integer := 0;
  v_is_anti_burst_strike boolean := false;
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

  -- Serializa peticiones concurrentes de la misma cuenta para evitar fugas en ráfagas y límites
  PERFORM pg_advisory_xact_lock(hashtextextended(v_user_id::text, 77));

  -- Toma reloj real dentro de la sección serializada para medir con precisión incluso ráfagas en cola
  v_now := clock_timestamp();
  v_minute_key := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI');
  v_hour_key := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24');
  v_day_key := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD');
  v_month_key := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM');

  SELECT
    lower(trim(coalesce(u.email, ''))),
    lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', '')))
    INTO v_email, v_raw_plan
  FROM auth.users u
  WHERE u.id = v_user_id
  LIMIT 1;

  IF v_raw_plan IN ('pro_max', 'pro+', 'pro-max', 'pro_mas') THEN
    v_plan_tier := 'pro_max';
    v_plan_monthly := 150000;
    v_plan_minute := 300;
    v_plan_hour := 6000;
    v_plan_day := 25000;
    v_burst_max_1s := 60;
    v_burst_max_3s := 100;
  ELSIF v_raw_plan = 'pro' THEN
    v_plan_tier := 'pro';
    v_plan_monthly := 75000;
    v_plan_minute := 200;
    v_plan_hour := 3000;
    v_plan_day := 12000;
    v_burst_max_1s := 40;
    v_burst_max_3s := 65;
  ELSIF v_raw_plan IN ('plus_max', 'plus+', 'plus-max', 'plus_mas', 'max') THEN
    v_plan_tier := 'plus_max';
    v_plan_monthly := 25000;
    v_plan_minute := 120;
    v_plan_hour := 1500;
    v_plan_day := 5000;
    v_burst_max_1s := 25;
    v_burst_max_3s := 40;
  ELSIF v_raw_plan = 'plus' THEN
    v_plan_tier := 'plus';
    v_plan_monthly := 8000;
    v_plan_minute := 60;
    v_plan_hour := 600;
    v_plan_day := 2000;
    v_burst_max_1s := 15;
    v_burst_max_3s := 25;
  ELSIF v_raw_plan IN ('free', 'gratuito') THEN
    v_plan_tier := 'free';
    v_plan_monthly := 1000;
    v_plan_minute := 20;
    v_plan_hour := 150;
    v_plan_day := 400;
    v_burst_max_1s := 8;
    v_burst_max_3s := 12;
  ELSIF v_email IN ('cristiancuerodiaz@gmail.com', 'cristiancuerodiaz@gmil.com') THEN
    v_plan_tier := 'plus_max';
    v_plan_monthly := 25000;
    v_plan_minute := 120;
    v_plan_hour := 1500;
    v_plan_day := 5000;
    v_burst_max_1s := 25;
    v_burst_max_3s := 40;
  ELSIF v_email IN ('jonhn295@gmail.com', 'jonnh295@gmail.com') THEN
    v_plan_tier := 'plus';
    v_plan_monthly := 8000;
    v_plan_minute := 60;
    v_plan_hour := 600;
    v_plan_day := 2000;
    v_burst_max_1s := 15;
    v_burst_max_3s := 25;
  ELSE
    v_plan_tier := 'free';
    v_plan_monthly := 1000;
    v_plan_minute := 20;
    v_plan_hour := 150;
    v_plan_day := 400;
    v_burst_max_1s := 8;
    v_burst_max_3s := 12;
  END IF;

  SELECT
    sl.per_minute_limit,
    sl.per_hour_limit,
    sl.daily_limit,
    COALESCE(sl.anti_burst_enabled, false),
    COALESCE(sl.is_suspended, false),
    sl.suspended_until,
    COALESCE(sl.suspend_message, '')
    INTO
      v_rule_minute,
      v_rule_hour,
      v_rule_day,
      v_anti_burst_enabled,
      v_is_suspended,
      v_suspended_until,
      v_suspend_message
  FROM public.servicio_limites sl
  WHERE sl.servicio_id = v_servicio_id
  LIMIT 1;

  IF v_plan_tier = 'free' THEN
    v_anti_burst_enabled := true;
  ELSE
    v_anti_burst_enabled := COALESCE(v_anti_burst_enabled, false);
  END IF;
  v_is_suspended := COALESCE(v_is_suspended, false);
  v_suspend_message := COALESCE(v_suspend_message, '');

  -- Levantar automáticamente la suspensión si el temporizador ya expiró
  IF v_is_suspended AND v_suspended_until IS NOT NULL AND v_suspended_until <= v_now THEN
    UPDATE public.servicio_limites
    SET
      is_suspended = false,
      suspended_until = NULL,
      suspend_message = ''
    WHERE servicio_id = v_servicio_id;

    v_is_suspended := false;
    v_suspended_until := NULL;
    v_suspend_message := '';
  END IF;

  -- Suspensión activa: devolver 503 de inmediato sin descontar cuota ni disparar ráfagas
  IF coalesce(p_enforce_limits, true) AND v_is_suspended THEN
    IF v_suspended_until IS NOT NULL AND v_suspended_until > v_now THEN
      v_retry_after := GREATEST(1, ceil(extract(epoch FROM (v_suspended_until - v_now)))::integer);
    ELSE
      v_retry_after := 0;
    END IF;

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
      'status', 503,
      'is_suspended', true,
      'suspended_until', v_suspended_until,
      'suspend_message', v_suspend_message,
      'retry_after_seconds', CASE WHEN v_retry_after > 0 THEN v_retry_after ELSE NULL END,
      'error', COALESCE(
        NULLIF(trim(v_suspend_message), ''),
        'Servicio suspendido temporalmente por el propietario.'
      ),
      'servicio_id', v_servicio_id,
      'plan_tier', v_plan_tier,
      'anti_burst_enabled', v_anti_burst_enabled
    );
  END IF;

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

  IF coalesce(p_enforce_limits, true) AND v_anti_burst_enabled THEN
    SELECT
      r.burst_timestamps,
      r.recent_signatures,
      r.strike_timestamps,
      r.cooldown_until
      INTO v_burst_raw, v_sig_raw, v_strikes_raw, v_cooldown_until
    FROM public.servicio_rafagas_estado r
    WHERE r.servicio_id = v_servicio_id;

    IF v_burst_raw IS NOT NULL THEN
      SELECT COALESCE(array_agg(t ORDER BY t), '{}'::timestamptz[])
        INTO v_burst_recent
      FROM unnest(v_burst_raw) AS t
      WHERE t > (v_now - interval '3 seconds');
    END IF;

    SELECT COUNT(*)::integer
      INTO v_in_last_1s
    FROM unnest(v_burst_recent) AS t
    WHERE t > (v_now - interval '1 second');

    v_in_last_3s := COALESCE(array_length(v_burst_recent, 1), 0);

    IF v_sig_raw IS NOT NULL AND jsonb_typeof(v_sig_raw) = 'array' THEN
      SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
        INTO v_sig_recent
      FROM jsonb_array_elements(v_sig_raw) AS elem
      WHERE NULLIF(trim(coalesce(elem ->> 'ts', '')), '') IS NOT NULL
        AND (elem ->> 'ts')::timestamptz > (v_now - interval '5 seconds');
    END IF;

    SELECT COUNT(*)::integer
      INTO v_identical_5s
    FROM jsonb_array_elements(v_sig_recent) AS elem
    WHERE COALESCE(elem ->> 'sig', '') = v_query_sig;

    IF v_strikes_raw IS NOT NULL THEN
      SELECT COALESCE(array_agg(t ORDER BY t), '{}'::timestamptz[])
        INTO v_strikes_recent
      FROM unnest(v_strikes_raw) AS t
      WHERE t > (v_now - interval '15 seconds');
    END IF;

    IF v_cooldown_until IS NOT NULL AND v_cooldown_until > v_now THEN
      v_retry_after := GREATEST(1, ceil(extract(epoch FROM (v_cooldown_until - v_now)))::integer);
      v_reject_error := format(
        'Bloqueo anti-ráfagas en enfriamiento (%ss) por peticiones insistentes.',
        v_retry_after
      );
    ELSE
      v_cooldown_until := NULL;
      IF v_in_last_1s >= v_burst_max_1s OR v_in_last_3s >= v_burst_max_3s THEN
        v_retry_after := 3;
        v_reject_error := format(
          'Bloqueo anti-ráfagas activado: máximo %s peticiones por segundo (%s cada 3s) en tu plan.',
          v_burst_max_1s,
          v_burst_max_3s
        );
        v_is_anti_burst_strike := true;
      ELSIF v_identical_5s >= v_identical_max_5s THEN
        v_retry_after := 5;
        v_reject_error := 'Bloqueo anti-ráfagas: se detectó un bucle de peticiones idénticas repetidas.';
        v_is_anti_burst_strike := true;
      END IF;
    END IF;
  END IF;

  IF coalesce(p_enforce_limits, true) THEN
    IF v_reject_error IS NULL THEN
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

      IF v_reject_error IS NOT NULL AND v_anti_burst_enabled THEN
        v_is_anti_burst_strike := true;
      END IF;
    END IF;

    IF v_reject_error IS NOT NULL THEN
      IF v_anti_burst_enabled THEN
        IF v_is_anti_burst_strike THEN
          v_strikes_recent := array_append(v_strikes_recent, v_now);
          IF COALESCE(array_length(v_strikes_recent, 1), 0) >= 3 THEN
            v_cooldown_until := v_now + make_interval(secs => v_cooldown_seconds);
            v_strikes_recent := '{}'::timestamptz[];
          END IF;
        END IF;

        INSERT INTO public.servicio_rafagas_estado (
          servicio_id, user_id, burst_timestamps, recent_signatures, strike_timestamps, cooldown_until, updated_at
        )
        VALUES (
          v_servicio_id, v_user_id, v_burst_recent, v_sig_recent, v_strikes_recent, v_cooldown_until, v_now
        )
        ON CONFLICT (servicio_id) DO UPDATE
          SET
            user_id = EXCLUDED.user_id,
            burst_timestamps = EXCLUDED.burst_timestamps,
            recent_signatures = EXCLUDED.recent_signatures,
            strike_timestamps = EXCLUDED.strike_timestamps,
            cooldown_until = EXCLUDED.cooldown_until,
            updated_at = EXCLUDED.updated_at;
      END IF;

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
        'is_suspended', false,
        'suspended_until', NULL,
        'suspend_message', '',
        'retry_after_seconds', CASE WHEN v_retry_after > 0 THEN v_retry_after ELSE NULL END,
        'error', v_reject_error,
        'servicio_id', v_servicio_id,
        'plan_tier', v_plan_tier,
        'anti_burst_enabled', v_anti_burst_enabled,
        'used_minute', v_service_minute_used,
        'used_hour', v_service_hour_used,
        'used_day', v_service_day_used,
        'used_month', v_account_month_used,
        'limit_month', v_plan_monthly
      );
    END IF;
  END IF;

  IF coalesce(p_enforce_limits, true) AND v_anti_burst_enabled THEN
    v_burst_recent := array_append(v_burst_recent, v_now);
    v_sig_recent := v_sig_recent || jsonb_build_array(
      jsonb_build_object('sig', v_query_sig, 'ts', v_now)
    );

    INSERT INTO public.servicio_rafagas_estado (
      servicio_id, user_id, burst_timestamps, recent_signatures, strike_timestamps, cooldown_until, updated_at
    )
    VALUES (
      v_servicio_id, v_user_id, v_burst_recent, v_sig_recent, v_strikes_recent, NULL, v_now
    )
    ON CONFLICT (servicio_id) DO UPDATE
      SET
        user_id = EXCLUDED.user_id,
        burst_timestamps = EXCLUDED.burst_timestamps,
        recent_signatures = EXCLUDED.recent_signatures,
        strike_timestamps = EXCLUDED.strike_timestamps,
        cooldown_until = EXCLUDED.cooldown_until,
        updated_at = EXCLUDED.updated_at;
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
    'is_suspended', false,
    'suspended_until', NULL,
    'suspend_message', '',
    'servicio_id', v_servicio_id,
    'plan_tier', v_plan_tier,
    'anti_burst_enabled', v_anti_burst_enabled,
    'used_minute', v_service_minute_used + 1,
    'used_hour', v_service_hour_used + 1,
    'used_day', v_service_day_used + 1,
    'used_month', v_account_month_used + 1,
    'limit_month', v_plan_monthly
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_service_traffic_by_key_hash(text, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consume_service_traffic_by_key_hash(text, boolean, text) TO anon, authenticated;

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
  v_minute_key text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI');
  v_hour_key text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24');
  v_day_key text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD');
  v_month_key text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM');

  v_exists boolean := false;
  v_total_keys integer := 0;
  v_total_counters integer := 0;
  v_minute integer := 0;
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
    INTO v_minute
  FROM public.servicio_trafico_contadores c
  WHERE c.servicio_id = p_servicio_id
    AND c.user_id = v_uid
    AND c.window_type = 'minute'
    AND c.window_key = v_minute_key;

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

  IF v_email <> ''
     AND v_email NOT IN ('cristiancuerodiaz@gmail.com', 'cristiancuerodiaz@gmil.com', 'jonhn295@gmail.com', 'jonnh295@gmail.com')
     AND to_regclass('public.uso_historico_cuentas') IS NOT NULL THEN
    PERFORM 1
    FROM auth.users u
    WHERE u.id = v_uid
      AND lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', '')))
          IN ('plus', 'plus_max', 'plus+', 'plus-max', 'plus_mas', 'max', 'pro', 'pro_max', 'pro+', 'pro-max', 'pro_mas');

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
    'minute_requests', COALESCE(v_minute, 0),
    'hourly_requests', COALESCE(v_hourly, 0),
    'daily_requests', COALESCE(v_daily, 0),
    'monthly_service_requests', COALESCE(v_monthly_service, 0),
    'account_monthly_requests', COALESCE(v_account_monthly, 0),
    'has_month_counter', COALESCE(v_has_month_counter, false),
    'minute_key', v_minute_key,
    'hour_key', v_hour_key,
    'day_key', v_day_key,
    'month_key', v_month_key
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_service_traffic_metrics(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_service_traffic_metrics(uuid) TO authenticated;

-- 3. RPC atómica para incrementar requests_count y last_used_at cuando responde coreCatalogCache en servidor.
CREATE OR REPLACE FUNCTION public.record_service_api_key_hit_by_key_hash(p_key_hash text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated integer := 0;
BEGIN
  IF coalesce(trim(p_key_hash), '') = '' THEN
    RETURN false;
  END IF;

  UPDATE public.servicio_api_keys k
  SET
    requests_count = COALESCE(k.requests_count, 0) + 1,
    last_used_at = now()
  FROM public.servicios s
  WHERE k.servicio_id = s.id
    AND k.key_hash = p_key_hash
    AND k.is_active = true
    AND s.is_active = true;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.record_service_api_key_hit_by_key_hash(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_service_api_key_hit_by_key_hash(text) TO anon, authenticated;

