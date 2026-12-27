-- BotVex / Search Link · Cloud API Text Generation (OpenRouter + Groq)
-- Extensión aditiva e idempotente sobre public.cloud_api_planes y public.cloud_api_claves.
-- Requiere haber ejecutado previamente supabase/cloud_api.sql.
-- Mantiene intactos los datos y cuotas de imágenes y audio existentes.

-- 1. Columnas de cuotas de texto en public.cloud_api_planes
ALTER TABLE public.cloud_api_planes
  ADD COLUMN IF NOT EXISTS text_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS monthly_text_tokens_limit bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS max_text_output_tokens integer NOT NULL DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS text_per_minute_limit integer NOT NULL DEFAULT 0;

UPDATE public.cloud_api_planes
SET text_enabled = true,
    monthly_text_tokens_limit = CASE plan_tier
      WHEN 'free' THEN 100000         -- 100 K tokens / mes (prueba gratuita)
      WHEN 'plus' THEN 5000000        -- 5 M tokens / mes
      WHEN 'plus_max' THEN 12000000   -- 12 M tokens / mes
      WHEN 'pro' THEN 25000000        -- 25 M tokens / mes
      WHEN 'pro_max' THEN 50000000    -- 50 M tokens / mes
      ELSE 0
    END,
    max_text_output_tokens = CASE plan_tier
      WHEN 'free' THEN 600
      WHEN 'plus' THEN 1000
      WHEN 'plus_max' THEN 1000
      WHEN 'pro' THEN 1200
      WHEN 'pro_max' THEN 1500
      ELSE 1000
    END,
    text_per_minute_limit = CASE plan_tier
      WHEN 'free' THEN 5
      WHEN 'plus' THEN 20
      WHEN 'plus_max' THEN 40
      WHEN 'pro' THEN 80
      WHEN 'pro_max' THEN 150
      ELSE 0
    END,
    updated_at = now();

-- 2. Columnas de consumo mensual de texto en public.cloud_api_claves
ALTER TABLE public.cloud_api_claves
  ADD COLUMN IF NOT EXISTS text_tokens_total bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS text_tokens_month_key text NULL,
  ADD COLUMN IF NOT EXISTS text_tokens_month bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS text_requests_total integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS text_recent_request_timestamps timestamptz[] NOT NULL DEFAULT '{}'::timestamptz[];

-- 3. RPC atómica para validar llave, plan, bolsa mensual de tokens y ráfaga por minuto
CREATE OR REPLACE FUNCTION public.authorize_cloud_api_text_by_key_hash(
  p_key_hash text,
  p_estimated_input_tokens integer DEFAULT 0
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
  v_tokens_month bigint := 0;
  v_est_input integer := GREATEST(0, COALESCE(p_estimated_input_tokens, 0));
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

  IF NOT FOUND OR NOT COALESCE(v_plan.text_enabled, false) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 403,
      'code', 'plan_required',
      'error', 'La generación de texto no está disponible en tu plan actual.'
    );
  END IF;

  -- Rollover mensual limpio en UTC
  IF v_key.text_tokens_month_key IS DISTINCT FROM v_month_key THEN
    v_tokens_month := 0;
  ELSE
    v_tokens_month := COALESCE(v_key.text_tokens_month, 0);
  END IF;

  IF v_tokens_month >= v_plan.monthly_text_tokens_limit THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'code', 'text_monthly_quota_exceeded',
      'error', 'Alcanzaste el límite mensual de tokens de texto de tu plan.'
    );
  END IF;

  IF v_tokens_month + v_est_input > v_plan.monthly_text_tokens_limit THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'code', 'text_monthly_quota_exceeded',
      'error', 'Esta solicitud supera los tokens disponibles en tu plan este mes.'
    );
  END IF;

  -- Ventana deslizante de 60s para anti-ráfaga
  SELECT COALESCE(array_agg(ts ORDER BY ts ASC), '{}'::timestamptz[])
    INTO v_recent
    FROM unnest(COALESCE(v_key.text_recent_request_timestamps, '{}'::timestamptz[])) AS ts
   WHERE ts >= v_window_start;

  IF COALESCE(array_length(v_recent, 1), 0) >= v_plan.text_per_minute_limit THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'code', 'text_rate_limit_exceeded',
      'retry_after_seconds', 15,
      'error', 'Superaste el límite de solicitudes de texto por minuto de tu plan. Espera unos segundos.'
    );
  END IF;

  UPDATE public.cloud_api_claves
     SET text_tokens_month_key = v_month_key,
         text_tokens_month = v_tokens_month,
         text_recent_request_timestamps = array_append(v_recent, v_now),
         last_used_at = v_now
   WHERE user_id = v_key.user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'user_id', v_key.user_id,
    'plan_tier', v_plan_tier,
    'text_tokens_month', v_tokens_month,
    'monthly_text_tokens_limit', v_plan.monthly_text_tokens_limit,
    'max_text_output_tokens', v_plan.max_text_output_tokens,
    'text_per_minute_limit', v_plan.text_per_minute_limit
  );
END;
$$;

-- 4. RPC atómica para descontar los tokens reales consumidos (entrada + salida)
CREATE OR REPLACE FUNCTION public.record_cloud_api_text_result(
  p_user_id uuid,
  p_prompt_tokens integer,
  p_completion_tokens integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_month_key text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM');
  v_add bigint := GREATEST(0, COALESCE(p_prompt_tokens, 0)) + GREATEST(0, COALESCE(p_completion_tokens, 0));
  v_key record;
  v_plan_tier text;
  v_limit bigint := 0;
  v_new_month bigint := 0;
  v_new_total bigint := 0;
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

  SELECT COALESCE(monthly_text_tokens_limit, 0)
    INTO v_limit
    FROM public.cloud_api_planes
   WHERE plan_tier = v_plan_tier;

  IF v_key.text_tokens_month_key IS DISTINCT FROM v_month_key THEN
    v_new_month := v_add;
  ELSE
    v_new_month := COALESCE(v_key.text_tokens_month, 0) + v_add;
  END IF;

  v_new_total := COALESCE(v_key.text_tokens_total, 0) + v_add;

  UPDATE public.cloud_api_claves
     SET text_tokens_month_key = v_month_key,
         text_tokens_month = v_new_month,
         text_tokens_total = v_new_total,
         text_requests_total = COALESCE(text_requests_total, 0) + 1,
         last_used_at = now()
   WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'text_tokens_month', v_new_month,
    'text_tokens_total', v_new_total,
    'monthly_text_tokens_limit', v_limit
  );
END;
$$;

-- 5. RPC para que la interfaz consulte las cuotas y consumo de tokens de texto de la cuenta actual
CREATE OR REPLACE FUNCTION public.get_my_cloud_api_text_usage()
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
  v_tokens_month bigint := 0;
  v_tokens_total bigint := 0;
  v_text_reqs integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 401, 'error', 'Inicia sesión para continuar.');
  END IF;

  v_plan_tier := public.resolve_user_plan_tier(v_uid);

  SELECT *
    INTO v_plan
    FROM public.cloud_api_planes
   WHERE plan_tier = v_plan_tier;

  SELECT text_tokens_month_key,
         text_tokens_month,
         text_tokens_total,
         text_requests_total
    INTO v_key
    FROM public.cloud_api_claves
   WHERE user_id = v_uid;

  IF FOUND THEN
    IF v_key.text_tokens_month_key = v_month_key THEN
      v_tokens_month := COALESCE(v_key.text_tokens_month, 0);
    END IF;
    v_tokens_total := COALESCE(v_key.text_tokens_total, 0);
    v_text_reqs := COALESCE(v_key.text_requests_total, 0);
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'plan_tier', v_plan_tier,
    'text_enabled', COALESCE(v_plan.text_enabled, false),
    'text_tokens_month', v_tokens_month,
    'text_tokens_total', v_tokens_total,
    'monthly_text_tokens_limit', COALESCE(v_plan.monthly_text_tokens_limit, 0),
    'max_text_output_tokens', COALESCE(v_plan.max_text_output_tokens, 1000),
    'text_per_minute_limit', COALESCE(v_plan.text_per_minute_limit, 0),
    'text_requests_total', v_text_reqs
  );
END;
$$;

REVOKE ALL ON FUNCTION public.authorize_cloud_api_text_by_key_hash(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.authorize_cloud_api_text_by_key_hash(text, integer) TO service_role;

REVOKE ALL ON FUNCTION public.record_cloud_api_text_result(uuid, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_cloud_api_text_result(uuid, integer, integer) TO service_role;

REVOKE ALL ON FUNCTION public.get_my_cloud_api_text_usage() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_cloud_api_text_usage() TO authenticated, service_role;
