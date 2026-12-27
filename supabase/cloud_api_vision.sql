-- BotVex / Search Link · Cloud API Vision (Image Understanding: OpenRouter + Groq)
-- Extensión aditiva e idempotente sobre public.cloud_api_planes y public.cloud_api_claves.
-- Requiere haber ejecutado previamente supabase/cloud_api.sql y supabase/cloud_api_bot_instructions.sql.
-- Mantiene intactos los datos y cuotas de compresión, almacenamiento, audio y texto existentes.

-- 1. Columnas de cuotas de visión en public.cloud_api_planes
ALTER TABLE public.cloud_api_planes
  ADD COLUMN IF NOT EXISTS vision_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS monthly_vision_images_limit integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS max_vision_file_bytes integer NOT NULL DEFAULT 4194304,
  ADD COLUMN IF NOT EXISTS max_vision_output_tokens integer NOT NULL DEFAULT 800,
  ADD COLUMN IF NOT EXISTS vision_per_minute_limit integer NOT NULL DEFAULT 0;

UPDATE public.cloud_api_planes
SET vision_enabled = true,
    monthly_vision_images_limit = CASE plan_tier
      WHEN 'free' THEN 20             -- 20 imágenes / mes (prueba gratuita)
      WHEN 'plus' THEN 300            -- 300 imágenes / mes
      WHEN 'plus_max' THEN 900        -- 900 imágenes / mes
      WHEN 'pro' THEN 3000            -- 3,000 imágenes / mes
      WHEN 'pro_max' THEN 7500        -- 7,500 imágenes / mes
      ELSE 0
    END,
    max_vision_file_bytes = CASE plan_tier
      WHEN 'free' THEN 4194304        -- 4 MB
      WHEN 'plus' THEN 5242880        -- 5 MB
      WHEN 'plus_max' THEN 8388608    -- 8 MB
      WHEN 'pro' THEN 10485760        -- 10 MB
      WHEN 'pro_max' THEN 10485760    -- 10 MB
      ELSE 4194304
    END,
    max_vision_output_tokens = CASE plan_tier
      WHEN 'free' THEN 500
      WHEN 'plus' THEN 800
      WHEN 'plus_max' THEN 1000
      WHEN 'pro' THEN 1200
      WHEN 'pro_max' THEN 1500
      ELSE 800
    END,
    vision_per_minute_limit = CASE plan_tier
      WHEN 'free' THEN 5
      WHEN 'plus' THEN 15
      WHEN 'plus_max' THEN 30
      WHEN 'pro' THEN 60
      WHEN 'pro_max' THEN 120
      ELSE 0
    END,
    updated_at = now();

-- 2. Columnas de consumo mensual e instrucciones de visión en public.cloud_api_claves
ALTER TABLE public.cloud_api_claves
  ADD COLUMN IF NOT EXISTS vision_images_month_key text NULL,
  ADD COLUMN IF NOT EXISTS vision_images_month integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS vision_images_total integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS vision_tokens_month_key text NULL,
  ADD COLUMN IF NOT EXISTS vision_tokens_month bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS vision_tokens_total bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS vision_recent_request_timestamps timestamptz[] NOT NULL DEFAULT '{}'::timestamptz[],
  ADD COLUMN IF NOT EXISTS vision_instructions text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS vision_instructions_updated_at timestamptz NULL;

-- 3. RPC atómica para validar llave, plan, tamaño máximo, cuota mensual de imágenes y ráfaga por minuto
CREATE OR REPLACE FUNCTION public.authorize_cloud_api_vision_by_key_hash(
  p_key_hash text,
  p_file_bytes integer DEFAULT 0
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
  v_images_month integer := 0;
  v_file_bytes integer := GREATEST(0, COALESCE(p_file_bytes, 0));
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

  IF NOT FOUND OR NOT COALESCE(v_plan.vision_enabled, false) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 403,
      'code', 'plan_required',
      'error', 'El análisis de visión no está disponible en tu plan actual.'
    );
  END IF;

  IF v_file_bytes > 0 AND v_file_bytes > v_plan.max_vision_file_bytes THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 413,
      'code', 'vision_file_too_large',
      'error', 'La imagen supera el tamaño máximo permitido para tu plan.'
    );
  END IF;

  -- Rollover mensual limpio en UTC
  IF v_key.vision_images_month_key IS DISTINCT FROM v_month_key THEN
    v_images_month := 0;
  ELSE
    v_images_month := COALESCE(v_key.vision_images_month, 0);
  END IF;

  IF v_images_month >= v_plan.monthly_vision_images_limit THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'code', 'vision_monthly_quota_exceeded',
      'error', 'Alcanzaste el límite mensual de análisis de imágenes de tu plan.'
    );
  END IF;

  -- Ventana deslizante de 60s para anti-ráfaga
  SELECT COALESCE(array_agg(ts ORDER BY ts ASC), '{}'::timestamptz[])
    INTO v_recent
    FROM unnest(COALESCE(v_key.vision_recent_request_timestamps, '{}'::timestamptz[])) AS ts
   WHERE ts >= v_window_start;

  IF COALESCE(array_length(v_recent, 1), 0) >= v_plan.vision_per_minute_limit THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'code', 'vision_rate_limit_exceeded',
      'retry_after_seconds', 15,
      'error', 'Superaste el límite de solicitudes de visión por minuto de tu plan. Espera unos segundos.'
    );
  END IF;

  UPDATE public.cloud_api_claves
     SET vision_images_month_key = v_month_key,
         vision_images_month = v_images_month,
         vision_recent_request_timestamps = array_append(v_recent, v_now),
         last_used_at = v_now
   WHERE user_id = v_key.user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'user_id', v_key.user_id,
    'plan_tier', v_plan_tier,
    'vision_images_month', v_images_month,
    'monthly_vision_images_limit', v_plan.monthly_vision_images_limit,
    'max_vision_file_bytes', v_plan.max_vision_file_bytes,
    'max_vision_output_tokens', v_plan.max_vision_output_tokens,
    'vision_per_minute_limit', v_plan.vision_per_minute_limit
  );
END;
$$;

-- 4. RPC atómica para descontar 1 imagen analizada + registrar tokens reales (uso interno admin)
CREATE OR REPLACE FUNCTION public.record_cloud_api_vision_result(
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
  v_add_tokens bigint := GREATEST(0, COALESCE(p_prompt_tokens, 0)) + GREATEST(0, COALESCE(p_completion_tokens, 0));
  v_key record;
  v_plan_tier text;
  v_limit integer := 0;
  v_new_images_month integer := 0;
  v_new_images_total integer := 0;
  v_new_tokens_month bigint := 0;
  v_new_tokens_total bigint := 0;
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

  SELECT COALESCE(monthly_vision_images_limit, 0)
    INTO v_limit
    FROM public.cloud_api_planes
   WHERE plan_tier = v_plan_tier;

  IF v_key.vision_images_month_key IS DISTINCT FROM v_month_key THEN
    v_new_images_month := 1;
  ELSE
    v_new_images_month := COALESCE(v_key.vision_images_month, 0) + 1;
  END IF;

  v_new_images_total := COALESCE(v_key.vision_images_total, 0) + 1;

  IF v_key.vision_tokens_month_key IS DISTINCT FROM v_month_key THEN
    v_new_tokens_month := v_add_tokens;
  ELSE
    v_new_tokens_month := COALESCE(v_key.vision_tokens_month, 0) + v_add_tokens;
  END IF;

  v_new_tokens_total := COALESCE(v_key.vision_tokens_total, 0) + v_add_tokens;

  UPDATE public.cloud_api_claves
     SET vision_images_month_key = v_month_key,
         vision_images_month = v_new_images_month,
         vision_images_total = v_new_images_total,
         vision_tokens_month_key = v_month_key,
         vision_tokens_month = v_new_tokens_month,
         vision_tokens_total = v_new_tokens_total,
         last_used_at = now()
   WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'vision_images_month', v_new_images_month,
    'vision_images_total', v_new_images_total,
    'monthly_vision_images_limit', v_limit,
    'vision_tokens_month', v_new_tokens_month,
    'vision_tokens_total', v_new_tokens_total
  );
END;
$$;

-- 5. RPC para que la interfaz consulte las cuotas y consumo de visión de la cuenta actual
CREATE OR REPLACE FUNCTION public.get_my_cloud_api_vision_usage()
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
  v_images_month integer := 0;
  v_images_total integer := 0;
  v_tokens_month bigint := 0;
  v_tokens_total bigint := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 401, 'error', 'Inicia sesión para continuar.');
  END IF;

  v_plan_tier := public.resolve_user_plan_tier(v_uid);

  SELECT *
    INTO v_plan
    FROM public.cloud_api_planes
   WHERE plan_tier = v_plan_tier;

  SELECT vision_images_month_key,
         vision_images_month,
         vision_images_total,
         vision_tokens_month_key,
         vision_tokens_month,
         vision_tokens_total
    INTO v_key
    FROM public.cloud_api_claves
   WHERE user_id = v_uid;

  IF FOUND THEN
    IF v_key.vision_images_month_key = v_month_key THEN
      v_images_month := COALESCE(v_key.vision_images_month, 0);
    END IF;
    v_images_total := COALESCE(v_key.vision_images_total, 0);
    IF v_key.vision_tokens_month_key = v_month_key THEN
      v_tokens_month := COALESCE(v_key.vision_tokens_month, 0);
    END IF;
    v_tokens_total := COALESCE(v_key.vision_tokens_total, 0);
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'plan_tier', v_plan_tier,
    'vision_enabled', COALESCE(v_plan.vision_enabled, false),
    'vision_images_month', v_images_month,
    'vision_images_total', v_images_total,
    'monthly_vision_images_limit', COALESCE(v_plan.monthly_vision_images_limit, 0),
    'max_vision_file_bytes', COALESCE(v_plan.max_vision_file_bytes, 4194304),
    'max_vision_output_tokens', COALESCE(v_plan.max_vision_output_tokens, 800),
    'vision_per_minute_limit', COALESCE(v_plan.vision_per_minute_limit, 0),
    'vision_tokens_month', v_tokens_month,
    'vision_tokens_total', v_tokens_total
  );
END;
$$;

-- 6. Actualizar lectura/guardado de instrucciones del bot para incluir Texto + Visión
CREATE OR REPLACE FUNCTION public.get_my_cloud_api_bot_instructions()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row record;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 401,
      'error', 'Inicia sesión para continuar.'
    );
  END IF;

  SELECT COALESCE(bot_instructions, '') AS bot_instructions,
         bot_instructions_updated_at,
         COALESCE(vision_instructions, '') AS vision_instructions,
         vision_instructions_updated_at
    INTO v_row
    FROM public.cloud_api_claves
   WHERE user_id = v_uid;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', true,
      'instructions', '',
      'vision_instructions', '',
      'updated_at', null,
      'vision_updated_at', null
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'instructions', COALESCE(v_row.bot_instructions, ''),
    'vision_instructions', COALESCE(v_row.vision_instructions, ''),
    'updated_at', v_row.bot_instructions_updated_at,
    'vision_updated_at', v_row.vision_instructions_updated_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.save_my_cloud_api_all_instructions(
  p_text_instructions text,
  p_vision_instructions text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_text text := trim(COALESCE(p_text_instructions, ''));
  v_clean_vision text := trim(COALESCE(p_vision_instructions, ''));
  v_now timestamptz := now();
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 401,
      'error', 'Inicia sesión para continuar.'
    );
  END IF;

  IF char_length(v_clean_text) > 1000 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 400,
      'code', 'instructions_too_long',
      'error', 'Las instrucciones de texto no pueden superar los 1000 caracteres.'
    );
  END IF;

  IF char_length(v_clean_vision) > 1000 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 400,
      'code', 'vision_instructions_too_long',
      'error', 'Las instrucciones de visión no pueden superar los 1000 caracteres.'
    );
  END IF;

  UPDATE public.cloud_api_claves
     SET bot_instructions = v_clean_text,
         bot_instructions_updated_at = v_now,
         vision_instructions = v_clean_vision,
         vision_instructions_updated_at = v_now
   WHERE user_id = v_uid;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 404,
      'code', 'cloud_api_key_required',
      'error', 'Abre Cloud API para activar tu clave antes de guardar instrucciones.'
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'instructions', v_clean_text,
    'vision_instructions', v_clean_vision,
    'updated_at', v_now,
    'vision_updated_at', v_now
  );
END;
$$;

-- 7. Lectura interna desde el servidor para inyectar instrucciones de visión en /api/v1/vision/analyze
CREATE OR REPLACE FUNCTION public.get_cloud_api_vision_instructions_by_user_id(
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_text text := '';
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', true, 'vision_instructions', '');
  END IF;

  SELECT COALESCE(vision_instructions, '')
    INTO v_text
    FROM public.cloud_api_claves
   WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'vision_instructions', COALESCE(v_text, '')
  );
END;
$$;

REVOKE ALL ON FUNCTION public.authorize_cloud_api_vision_by_key_hash(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.authorize_cloud_api_vision_by_key_hash(text, integer) TO service_role;

REVOKE ALL ON FUNCTION public.record_cloud_api_vision_result(uuid, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_cloud_api_vision_result(uuid, integer, integer) TO service_role;

REVOKE ALL ON FUNCTION public.get_my_cloud_api_vision_usage() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_cloud_api_vision_usage() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_my_cloud_api_bot_instructions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_cloud_api_bot_instructions() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.save_my_cloud_api_all_instructions(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_my_cloud_api_all_instructions(text, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_cloud_api_vision_instructions_by_user_id(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_cloud_api_vision_instructions_by_user_id(uuid) TO service_role;
