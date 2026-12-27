-- BotVex / Search Link · Cloud API Audio Transcription (Whisper / OpenRouter / Groq)
-- Extensión aditiva e idempotente sobre public.cloud_api_planes y public.cloud_api_claves.
-- Requiere haber ejecutado previamente supabase/cloud_api.sql.
-- Nota: Cloud API sigue siendo premium (plan gratuito con cupo 0) hasta que se habilite la prueba gratuita.

-- 1. Columnas de cuotas de audio en public.cloud_api_planes
ALTER TABLE public.cloud_api_planes
  ADD COLUMN IF NOT EXISTS audio_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS monthly_audio_seconds_limit integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS max_audio_bytes bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS max_audio_seconds_per_file integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS audio_per_minute_limit integer NOT NULL DEFAULT 0;

UPDATE public.cloud_api_planes
SET audio_enabled = true,
    monthly_audio_seconds_limit = CASE plan_tier
      WHEN 'free' THEN 300        -- 5 min / mes (prueba gratuita)
      WHEN 'plus' THEN 10800      -- 3 horas / mes
      WHEN 'plus_max' THEN 28800  -- 8 horas / mes
      WHEN 'pro' THEN 72000       -- 20 horas / mes
      WHEN 'pro_max' THEN 180000  -- 50 horas / mes
      ELSE 0
    END,
    max_audio_bytes = CASE plan_tier
      WHEN 'free' THEN 4194304        -- 4 MB máx. por archivo (directo)
      WHEN 'plus' THEN 5242880        -- 5 MB máx. por archivo
      WHEN 'plus_max' THEN 8388608    -- 8 MB máx. por archivo
      WHEN 'pro' THEN 15728640        -- 15 MB máx. por archivo
      WHEN 'pro_max' THEN 15728640    -- 15 MB máx. por archivo
      ELSE 0
    END,
    max_audio_seconds_per_file = CASE plan_tier
      WHEN 'free' THEN 60
      WHEN 'plus' THEN 120
      WHEN 'plus_max' THEN 180
      WHEN 'pro' THEN 300
      WHEN 'pro_max' THEN 300
      ELSE 0
    END,
    audio_per_minute_limit = CASE plan_tier
      WHEN 'free' THEN 5
      WHEN 'plus' THEN 15
      WHEN 'plus_max' THEN 30
      WHEN 'pro' THEN 60
      WHEN 'pro_max' THEN 120
      ELSE 0
    END,
    updated_at = now();

-- 2. Columnas de consumo mensual de audio en public.cloud_api_claves
ALTER TABLE public.cloud_api_claves
  ADD COLUMN IF NOT EXISTS audio_seconds_total numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS audio_seconds_month_key text NULL,
  ADD COLUMN IF NOT EXISTS audio_seconds_month numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS audio_requests_total integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS audio_recent_request_timestamps timestamptz[] NOT NULL DEFAULT '{}'::timestamptz[];

-- 3. RPC atómica para validar llave, plan, peso máximo, cuota mensual de segundos y ráfaga por minuto
CREATE OR REPLACE FUNCTION public.authorize_cloud_api_audio_by_key_hash(
  p_key_hash text,
  p_input_bytes bigint DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key record;
  v_plan_tier text;
  v_plan record;
  v_month_key text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM');
  v_now timestamptz := now();
  v_window_start timestamptz := v_now - interval '60 seconds';
  v_recent timestamptz[] := '{}'::timestamptz[];
  v_audio_month numeric(12,2) := 0;
BEGIN
  IF p_key_hash IS NULL OR length(trim(p_key_hash)) < 16 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 401,
      'code', 'invalid_key',
      'error', 'Clave de Cloud API inválida.'
    );
  END IF;

  SELECT *
    INTO v_key
    FROM public.cloud_api_claves
   WHERE key_hash = trim(p_key_hash)
     AND is_active = true
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 401,
      'code', 'invalid_key',
      'error', 'Clave de Cloud API inválida o revocada.'
    );
  END IF;

  v_plan_tier := public.resolve_user_plan_tier(v_key.user_id);

  SELECT *
    INTO v_plan
    FROM public.cloud_api_planes
   WHERE plan_tier = v_plan_tier;

  IF NOT FOUND OR NOT COALESCE(v_plan.audio_enabled, false) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 403,
      'code', 'plan_required',
      'error', 'La transcripción de audio requiere un plan de pago activo (Plus, Plus+, Pro o Pro+).'
    );
  END IF;

  IF p_input_bytes > v_plan.max_audio_bytes THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 413,
      'code', 'audio_file_too_large',
      'error', format('El audio supera el máximo permitido por tu plan (%s bytes).', v_plan.max_audio_bytes)
    );
  END IF;

  -- Rollover mensual limpio en UTC
  IF v_key.audio_seconds_month_key IS DISTINCT FROM v_month_key THEN
    v_audio_month := 0;
  ELSE
    v_audio_month := COALESCE(v_key.audio_seconds_month, 0);
  END IF;

  IF v_audio_month >= v_plan.monthly_audio_seconds_limit THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'code', 'audio_monthly_quota_exceeded',
      'error', 'Alcanzaste el límite mensual de segundos de audio de tu plan.'
    );
  END IF;

  -- Ventana deslizante de 60s para anti-ráfaga
  SELECT COALESCE(array_agg(ts ORDER BY ts ASC), '{}'::timestamptz[])
    INTO v_recent
    FROM unnest(COALESCE(v_key.audio_recent_request_timestamps, '{}'::timestamptz[])) AS ts
   WHERE ts >= v_window_start;

  IF COALESCE(array_length(v_recent, 1), 0) >= v_plan.audio_per_minute_limit THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'code', 'audio_rate_limit_exceeded',
      'retry_after_seconds', 15,
      'error', 'Superaste el límite de audios por minuto de tu plan. Espera unos segundos.'
    );
  END IF;

  UPDATE public.cloud_api_claves
     SET audio_seconds_month_key = v_month_key,
         audio_seconds_month = v_audio_month,
         audio_recent_request_timestamps = array_append(v_recent, v_now),
         last_used_at = v_now
   WHERE user_id = v_key.user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'user_id', v_key.user_id,
    'plan_tier', v_plan_tier,
    'audio_seconds_month', v_audio_month,
    'monthly_audio_seconds_limit', v_plan.monthly_audio_seconds_limit,
    'max_audio_bytes', v_plan.max_audio_bytes,
    'max_audio_seconds_per_file', v_plan.max_audio_seconds_per_file,
    'audio_per_minute_limit', v_plan.audio_per_minute_limit
  );
END;
$$;

-- 4. RPC atómica para descontar los segundos reales transcritos
CREATE OR REPLACE FUNCTION public.record_cloud_api_audio_result(
  p_user_id uuid,
  p_seconds numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_month_key text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM');
  v_add numeric(12,2) := GREATEST(0, ROUND(COALESCE(p_seconds, 0)::numeric, 2));
  v_key record;
  v_plan_tier text;
  v_limit integer := 0;
  v_new_month numeric(12,2) := 0;
  v_new_total numeric(12,2) := 0;
BEGIN
  SELECT *
    INTO v_key
    FROM public.cloud_api_claves
   WHERE user_id = p_user_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'status', 404, 'error', 'Clave de Cloud API no encontrada.');
  END IF;

  v_plan_tier := public.resolve_user_plan_tier(p_user_id);

  SELECT COALESCE(monthly_audio_seconds_limit, 0)
    INTO v_limit
    FROM public.cloud_api_planes
   WHERE plan_tier = v_plan_tier;

  IF v_key.audio_seconds_month_key IS DISTINCT FROM v_month_key THEN
    v_new_month := v_add;
  ELSE
    v_new_month := COALESCE(v_key.audio_seconds_month, 0) + v_add;
  END IF;

  v_new_total := COALESCE(v_key.audio_seconds_total, 0) + v_add;

  UPDATE public.cloud_api_claves
     SET audio_seconds_month_key = v_month_key,
         audio_seconds_month = v_new_month,
         audio_seconds_total = v_new_total,
         audio_requests_total = COALESCE(audio_requests_total, 0) + 1,
         last_used_at = now()
   WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'audio_seconds_month', v_new_month,
    'audio_seconds_total', v_new_total,
    'monthly_audio_seconds_limit', v_limit
  );
END;
$$;

-- 5. RPC para que la interfaz consulte las cuotas y consumo de audio de la cuenta actual
CREATE OR REPLACE FUNCTION public.get_my_cloud_api_audio_usage()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_month_key text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM');
  v_plan_tier text;
  v_plan record;
  v_key record;
  v_audio_month numeric(12,2) := 0;
  v_audio_total numeric(12,2) := 0;
  v_audio_reqs integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 401, 'error', 'Inicia sesión para continuar.');
  END IF;

  v_plan_tier := public.resolve_user_plan_tier(v_uid);

  SELECT *
    INTO v_plan
    FROM public.cloud_api_planes
   WHERE plan_tier = v_plan_tier;

  SELECT audio_seconds_month_key,
         audio_seconds_month,
         audio_seconds_total,
         audio_requests_total
    INTO v_key
    FROM public.cloud_api_claves
   WHERE user_id = v_uid;

  IF FOUND THEN
    IF v_key.audio_seconds_month_key = v_month_key THEN
      v_audio_month := COALESCE(v_key.audio_seconds_month, 0);
    END IF;
    v_audio_total := COALESCE(v_key.audio_seconds_total, 0);
    v_audio_reqs := COALESCE(v_key.audio_requests_total, 0);
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'plan_tier', v_plan_tier,
    'audio_enabled', COALESCE(v_plan.audio_enabled, false),
    'audio_seconds_month', v_audio_month,
    'audio_seconds_total', v_audio_total,
    'monthly_audio_seconds_limit', COALESCE(v_plan.monthly_audio_seconds_limit, 0),
    'max_audio_bytes', COALESCE(v_plan.max_audio_bytes, 0),
    'max_audio_seconds_per_file', COALESCE(v_plan.max_audio_seconds_per_file, 0),
    'audio_per_minute_limit', COALESCE(v_plan.audio_per_minute_limit, 0),
    'audio_requests_total', v_audio_reqs
  );
END;
$$;

REVOKE ALL ON FUNCTION public.authorize_cloud_api_audio_by_key_hash(text, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.authorize_cloud_api_audio_by_key_hash(text, bigint) TO service_role;

REVOKE ALL ON FUNCTION public.record_cloud_api_audio_result(uuid, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_cloud_api_audio_result(uuid, numeric) TO service_role;

REVOKE ALL ON FUNCTION public.get_my_cloud_api_audio_usage() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_cloud_api_audio_usage() TO authenticated, service_role;
