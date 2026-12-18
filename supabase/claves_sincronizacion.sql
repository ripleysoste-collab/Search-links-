-- Search Link · Clave secreta de sincronización (auto-recuperación pull-on-boot)
-- Ejecutar este script una sola vez en Supabase -> SQL Editor.
-- Requiere haber ejecutado previamente public.servicios, public.servicio_productos,
-- public.organizacion, public.servicio_trafico_contadores y public.servicio_limites.

CREATE TABLE IF NOT EXISTS public.claves_sincronizacion (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  key_hash text NOT NULL UNIQUE,
  key_prefix text NOT NULL,
  secret_key text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  requests_count integer NOT NULL DEFAULT 0 CHECK (requests_count >= 0),
  last_used_at timestamptz NULL,
  last_scope text NULL,
  recent_pull_timestamps timestamptz[] NOT NULL DEFAULT '{}'::timestamptz[],
  last_identical_sig text NULL,
  last_identical_at timestamptz NULL,
  rotated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT claves_sincronizacion_secret_len_chk
    CHECK (char_length(secret_key) >= 20 AND char_length(secret_key) <= 128),
  CONSTRAINT claves_sincronizacion_prefix_chk
    CHECK (secret_key LIKE 'sl_sync_%')
);

CREATE INDEX IF NOT EXISTS idx_claves_sincronizacion_hash
  ON public.claves_sincronizacion (key_hash)
  WHERE is_active = true;

CREATE OR REPLACE FUNCTION public.set_claves_sincronizacion_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_claves_sincronizacion_updated_at
  ON public.claves_sincronizacion;
CREATE TRIGGER trg_claves_sincronizacion_updated_at
  BEFORE UPDATE ON public.claves_sincronizacion
  FOR EACH ROW
  EXECUTE FUNCTION public.set_claves_sincronizacion_updated_at();

-- Seguridad estricta: RLS obligatorio, sin acceso alguno para visitantes anónimos.
ALTER TABLE public.claves_sincronizacion ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claves_sincronizacion FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.claves_sincronizacion FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.claves_sincronizacion TO authenticated;

DROP POLICY IF EXISTS "claves_sincronizacion_select_own" ON public.claves_sincronizacion;
CREATE POLICY "claves_sincronizacion_select_own"
  ON public.claves_sincronizacion
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "claves_sincronizacion_insert_own" ON public.claves_sincronizacion;
CREATE POLICY "claves_sincronizacion_insert_own"
  ON public.claves_sincronizacion
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "claves_sincronizacion_update_own" ON public.claves_sincronizacion;
CREATE POLICY "claves_sincronizacion_update_own"
  ON public.claves_sincronizacion
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "claves_sincronizacion_delete_own" ON public.claves_sincronizacion;
CREATE POLICY "claves_sincronizacion_delete_own"
  ON public.claves_sincronizacion
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Bloquea en base de datos la creación/rotación de claves de sincronización para cuentas en plan Gratuito.
CREATE OR REPLACE FUNCTION public.enforce_claves_sincronizacion_plan_tier()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_tier text := 'free';
BEGIN
  v_tier := coalesce(public.resolve_user_plan_tier(NEW.user_id), 'free');
  IF v_tier = 'free' THEN
    IF TG_OP = 'UPDATE'
       AND COALESCE(NEW.is_active, false) = false
       AND NEW.key_hash IS NOT DISTINCT FROM OLD.key_hash
       AND NEW.secret_key IS NOT DISTINCT FROM OLD.secret_key THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'La clave secreta de sincronización requiere un plan de pago activo (Plus, Plus+, Pro o Pro+).';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_claves_sincronizacion_plan_tier
  ON public.claves_sincronizacion;
CREATE TRIGGER trg_enforce_claves_sincronizacion_plan_tier
  BEFORE INSERT OR UPDATE ON public.claves_sincronizacion
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_claves_sincronizacion_plan_tier();

-- RPC atómica para /api/v1/sync/pull:
-- 1) Verifica hash de la clave sl_sync_ y que la cuenta tenga plan Plus o superior.
-- 2) Aplica protección anti-bucles (máx. 6 recuperaciones/min y enfriamiento de 10s para la misma consulta).
-- 3) Permite únicamente alcance completo ('all') o un servicio específico (por slug o UUID).
-- 4) Descuenta Opción A: 1 petición por cada servicio devuelto en servicio_trafico_contadores.
-- 5) Devuelve el mismo formato JSON que el webhook de sincronización.
CREATE OR REPLACE FUNCTION public.pull_sync_catalog_by_key_hash(
  p_key_hash text,
  p_scope text DEFAULT 'all',
  p_service_ref text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_key_row public.claves_sincronizacion%ROWTYPE;
  v_tier text := 'free';
  v_plan_monthly integer := 8000;
  v_now timestamptz := clock_timestamp();
  v_minute_key text;
  v_hour_key text;
  v_day_key text;
  v_month_key text;

  v_clean_scope text := lower(trim(coalesce(p_scope, 'all')));
  v_clean_ref text := trim(coalesce(p_service_ref, ''));
  v_sig text;
  v_recent_pulls timestamptz[] := '{}'::timestamptz[];
  v_account_month_used integer := 0;

  v_org_name text := 'Sin nombre';
  v_org_logo text := NULL;

  v_services_json jsonb := '[]'::jsonb;
  v_service_ids uuid[] := '{}'::uuid[];
  v_service_count integer := 0;
  v_total_products integer := 0;
  v_sid uuid;
  v_retry_after integer := 0;
BEGIN
  IF coalesce(trim(p_key_hash), '') = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 401,
      'error', 'Clave secreta de sincronización inválida.'
    );
  END IF;

  SELECT *
    INTO v_key_row
  FROM public.claves_sincronizacion
  WHERE key_hash = trim(p_key_hash)
    AND is_active = true
  LIMIT 1;

  IF v_key_row.user_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 401,
      'error', 'Clave secreta de sincronización inválida o rotada.'
    );
  END IF;

  -- Serializa peticiones concurrentes de la misma cuenta
  PERFORM pg_advisory_xact_lock(hashtextextended(v_key_row.user_id::text, 77));
  v_now := clock_timestamp();

  -- Verifica que el propietario mantenga un plan de pago activo
  v_tier := coalesce(public.resolve_user_plan_tier(v_key_row.user_id), 'free');
  IF v_tier = 'pro_max' THEN
    v_plan_monthly := 150000;
  ELSIF v_tier = 'pro' THEN
    v_plan_monthly := 75000;
  ELSIF v_tier = 'plus_max' THEN
    v_plan_monthly := 25000;
  ELSIF v_tier = 'plus' THEN
    v_plan_monthly := 8000;
  ELSE
    RETURN jsonb_build_object(
      'ok', false,
      'status', 403,
      'error', 'La clave secreta de sincronización requiere un plan Plus o superior activo.'
    );
  END IF;

  -- Normaliza alcance permitido: 'all' o servicio único
  IF v_clean_ref <> '' THEN
    v_clean_scope := 'single';
    v_sig := 'single:' || lower(v_clean_ref);
  ELSE
    v_clean_scope := 'all';
    v_sig := 'all';
  END IF;

  -- Anti-bucles: máx 6 pulls por minuto por cuenta y 10s entre pulls idénticos
  SELECT COALESCE(array_agg(t ORDER BY t), '{}'::timestamptz[])
    INTO v_recent_pulls
  FROM unnest(COALESCE(v_key_row.recent_pull_timestamps, '{}'::timestamptz[])) AS t
  WHERE t > (v_now - interval '60 seconds');

  IF v_key_row.last_identical_sig = v_sig
     AND v_key_row.last_identical_at IS NOT NULL
     AND v_key_row.last_identical_at > (v_now - interval '10 seconds') THEN
    v_retry_after := GREATEST(
      1,
      ceil(extract(epoch FROM ((v_key_row.last_identical_at + interval '10 seconds') - v_now)))::integer
    );
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'retry_after_seconds', v_retry_after,
      'error', format(
        'Enfriamiento anti-bucles activo: espera %ss antes de repetir esta sincronización.',
        v_retry_after
      )
    );
  END IF;

  IF COALESCE(array_length(v_recent_pulls, 1), 0) >= 6 THEN
    v_retry_after := 15;
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'retry_after_seconds', v_retry_after,
      'error', 'Límite anti-bucles alcanzado: máximo 6 recuperaciones por minuto en tu cuenta.'
    );
  END IF;

  -- Carga organización
  SELECT
    COALESCE(NULLIF(trim(o.nombre), ''), 'Sin nombre'),
    NULLIF(trim(coalesce(o.logo_url, '')), '')
    INTO v_org_name, v_org_logo
  FROM public.organizacion o
  WHERE o.user_id = v_key_row.user_id
  LIMIT 1;

  v_org_name := COALESCE(v_org_name, 'Sin nombre');

  -- Construye servicios y productos en el mismo formato que el webhook
  WITH matched_services AS (
    SELECT s.id, s.public_slug, s.nombre, s.is_active, s.created_at
    FROM public.servicios s
    WHERE s.user_id = v_key_row.user_id
      AND (
        v_clean_scope = 'all'
        OR lower(trim(s.public_slug)) = lower(v_clean_ref)
        OR s.id::text = v_clean_ref
      )
    ORDER BY s.created_at DESC
  ),
  services_with_products AS (
    SELECT
      ms.id,
      COALESCE(NULLIF(trim(ms.public_slug), ''), ms.id::text) AS slug,
      COALESCE(NULLIF(trim(ms.nombre), ''), 'Servicio') AS nombre,
      (ms.is_active IS DISTINCT FROM false) AS activo,
      ms.created_at,
      COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', p.id::text,
            'nombre', COALESCE(p.nombre, 'Producto'),
            'categoria', COALESCE(NULLIF(trim(p.categoria), ''), 'General'),
            'subcategoria', COALESCE(NULLIF(trim(p.subcategoria), ''), NULLIF(trim(p.categoria), ''), 'General'),
            'descripcion', COALESCE(p.descripcion, ''),
            'imagen_url', COALESCE(p.image_url, ''),
            'url', COALESCE(p.image_url, '')
          )
          ORDER BY COALESCE(p.position, 0) ASC, p.created_at ASC
        )
        FROM public.servicio_productos p
        WHERE p.servicio_id = ms.id
      ), '[]'::jsonb) AS productos
    FROM matched_services ms
  )
  SELECT
    COALESCE(array_agg(swp.id), '{}'::uuid[]),
    COUNT(*)::integer,
    COALESCE(SUM(jsonb_array_length(swp.productos)), 0)::integer,
    COALESCE(jsonb_agg(
      jsonb_build_object(
        'id', swp.id::text,
        'slug', swp.slug,
        'nombre', swp.nombre,
        'activo', swp.activo,
        'creado_en', swp.created_at,
        'total_productos', jsonb_array_length(swp.productos),
        'productos', swp.productos
      )
      ORDER BY swp.created_at DESC
    ), '[]'::jsonb)
    INTO v_service_ids, v_service_count, v_total_products, v_services_json
  FROM services_with_products swp;

  IF v_clean_scope = 'single' AND v_service_count = 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 404,
      'error', 'Servicio no encontrado en esta cuenta.'
    );
  END IF;

  -- Ventanas UTC para cuota y contadores
  v_minute_key := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI');
  v_hour_key := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24');
  v_day_key := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD');
  v_month_key := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM');

  -- Opción A: valida cuota mensual antes de descontar 1 petición por servicio devuelto
  SELECT COALESCE(SUM(c.requests_count), 0)::integer
    INTO v_account_month_used
  FROM public.servicio_trafico_contadores c
  WHERE c.user_id = v_key_row.user_id
    AND c.window_type = 'month'
    AND c.window_key = v_month_key;

  IF v_service_count > 0 AND (v_account_month_used + v_service_count) > v_plan_monthly THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'used_month', v_account_month_used,
      'required_requests', v_service_count,
      'limit_month', v_plan_monthly,
      'error', format(
        'Cuota mensual insuficiente: esta recuperación requiere %s peticiones y te quedan %s en tu plan.',
        v_service_count,
        GREATEST(0, v_plan_monthly - v_account_month_used)
      )
    );
  END IF;

  -- Descuenta 1 petición por cada servicio devuelto
  IF v_service_count > 0 THEN
    FOREACH v_sid IN ARRAY v_service_ids LOOP
      INSERT INTO public.servicio_trafico_contadores (
        servicio_id, user_id, window_type, window_key, requests_count, blocked_count
      )
      VALUES
        (v_sid, v_key_row.user_id, 'minute', v_minute_key, 1, 0),
        (v_sid, v_key_row.user_id, 'hour', v_hour_key, 1, 0),
        (v_sid, v_key_row.user_id, 'day', v_day_key, 1, 0),
        (v_sid, v_key_row.user_id, 'month', v_month_key, 1, 0)
      ON CONFLICT (servicio_id, window_type, window_key) DO UPDATE
        SET requests_count = public.servicio_trafico_contadores.requests_count + 1;
    END LOOP;
  END IF;

  -- Actualiza auditoría y ventana anti-bucles de la clave secreta
  v_recent_pulls := array_append(v_recent_pulls, v_now);
  UPDATE public.claves_sincronizacion
  SET
    requests_count = COALESCE(requests_count, 0) + v_service_count,
    last_used_at = v_now,
    last_scope = CASE WHEN v_clean_scope = 'single' THEN 'single:' || v_clean_ref ELSE 'all' END,
    recent_pull_timestamps = v_recent_pulls,
    last_identical_sig = v_sig,
    last_identical_at = v_now
  WHERE user_id = v_key_row.user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'status', 200,
    'plan_tier', v_tier,
    'requests_deducted', v_service_count,
    'used_month', v_account_month_used + v_service_count,
    'limit_month', v_plan_monthly,
    'payload', jsonb_build_object(
      'event', 'searchlink.catalog.sync',
      'version', '1.0',
      'synced_at', v_now,
      'scope', v_clean_scope,
      'organizacion', jsonb_build_object(
        'nombre', v_org_name,
        'logo_url', v_org_logo
      ),
      'total_servicios', v_service_count,
      'total_productos', v_total_products,
      'servicios', v_services_json
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.pull_sync_catalog_by_key_hash(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pull_sync_catalog_by_key_hash(text, text, text) TO service_role;
