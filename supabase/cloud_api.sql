-- BotVex / Search Link · Cloud API (Compresión WebP + Almacenamiento por MB en Cloudflare R2)
-- Paso 3: Tablas, límites por plan, RLS y RPCs atómicas (incluye reemplazo y eliminación de imágenes).
-- Requiere haber ejecutado previamente public.resolve_user_plan_tier(uuid).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Catálogo oficial de límites de Cloud API por plan
CREATE TABLE IF NOT EXISTS public.cloud_api_planes (
  plan_tier text PRIMARY KEY CHECK (
    plan_tier IN ('free', 'plus', 'plus_max', 'pro', 'pro_max')
  ),
  display_name text NOT NULL,
  cloud_api_enabled boolean NOT NULL DEFAULT false,
  storage_limit_bytes bigint NOT NULL CHECK (storage_limit_bytes >= 0),
  max_file_bytes bigint NOT NULL CHECK (max_file_bytes >= 0),
  monthly_compressions_limit integer NOT NULL CHECK (monthly_compressions_limit >= 0),
  per_minute_limit integer NOT NULL CHECK (per_minute_limit >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.cloud_api_planes (
  plan_tier,
  display_name,
  cloud_api_enabled,
  storage_limit_bytes,
  max_file_bytes,
  monthly_compressions_limit,
  per_minute_limit
)
VALUES
  ('free', 'Gratuito', true, 5242880, 4194304, 20, 5),            -- 5 MB / 4 MB por foto / 20 mes / 5 min
  ('plus', 'Plus', true, 52428800, 8388608, 400, 15),           -- 50 MB / 8 MB por foto / 400 mes / 15 min
  ('plus_max', 'Plus+', true, 157286400, 12582912, 1200, 30),   -- 150 MB / 12 MB por foto / 1,200 mes / 30 min
  ('pro', 'Pro', true, 524288000, 20971520, 4000, 60),          -- 500 MB / 20 MB por foto / 4,000 mes / 60 min
  ('pro_max', 'Pro+', true, 1073741824, 20971520, 10000, 120)   -- 1 GB / 20 MB por foto / 10,000 mes / 120 min
ON CONFLICT (plan_tier) DO UPDATE
  SET display_name = EXCLUDED.display_name,
      cloud_api_enabled = EXCLUDED.cloud_api_enabled,
      storage_limit_bytes = EXCLUDED.storage_limit_bytes,
      max_file_bytes = EXCLUDED.max_file_bytes,
      monthly_compressions_limit = EXCLUDED.monthly_compressions_limit,
      per_minute_limit = EXCLUDED.per_minute_limit,
      updated_at = now();

ALTER TABLE public.cloud_api_planes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_api_planes FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.cloud_api_planes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.cloud_api_planes TO authenticated;

DROP POLICY IF EXISTS "cloud_api_planes_select_authenticated" ON public.cloud_api_planes;
CREATE POLICY "cloud_api_planes_select_authenticated"
  ON public.cloud_api_planes
  FOR SELECT
  TO authenticated
  USING (true);

-- 2. Claves personales de Cloud API (prefijo sl_cloud_)
CREATE TABLE IF NOT EXISTS public.cloud_api_claves (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  key_hash text NOT NULL UNIQUE,
  key_prefix text NOT NULL,
  api_key text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  compressions_total integer NOT NULL DEFAULT 0 CHECK (compressions_total >= 0),
  compressions_month_key text NULL,
  compressions_month integer NOT NULL DEFAULT 0 CHECK (compressions_month >= 0),
  recent_request_timestamps timestamptz[] NOT NULL DEFAULT '{}'::timestamptz[],
  rotated_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cloud_api_claves_len_chk
    CHECK (char_length(api_key) >= 24 AND char_length(api_key) <= 128),
  CONSTRAINT cloud_api_claves_prefix_chk
    CHECK (api_key LIKE 'sl_cloud_%')
);

CREATE INDEX IF NOT EXISTS idx_cloud_api_claves_hash
  ON public.cloud_api_claves (key_hash)
  WHERE is_active = true;

CREATE OR REPLACE FUNCTION public.set_cloud_api_claves_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cloud_api_claves_updated_at
  ON public.cloud_api_claves;
CREATE TRIGGER trg_cloud_api_claves_updated_at
  BEFORE UPDATE ON public.cloud_api_claves
  FOR EACH ROW
  EXECUTE FUNCTION public.set_cloud_api_claves_updated_at();

ALTER TABLE public.cloud_api_claves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_api_claves FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.cloud_api_claves FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cloud_api_claves TO authenticated;

DROP POLICY IF EXISTS "cloud_api_claves_select_own" ON public.cloud_api_claves;
CREATE POLICY "cloud_api_claves_select_own"
  ON public.cloud_api_claves
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "cloud_api_claves_insert_own" ON public.cloud_api_claves;
CREATE POLICY "cloud_api_claves_insert_own"
  ON public.cloud_api_claves
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "cloud_api_claves_update_own" ON public.cloud_api_claves;
CREATE POLICY "cloud_api_claves_update_own"
  ON public.cloud_api_claves
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "cloud_api_claves_delete_own" ON public.cloud_api_claves;
CREATE POLICY "cloud_api_claves_delete_own"
  ON public.cloud_api_claves
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Impide en base de datos crear o activar claves de Cloud API para cuentas en plan Gratuito
CREATE OR REPLACE FUNCTION public.enforce_cloud_api_claves_plan_tier()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_tier text := 'free';
  v_enabled boolean := false;
BEGIN
  v_tier := coalesce(public.resolve_user_plan_tier(NEW.user_id), 'free');
  SELECT coalesce(p.cloud_api_enabled, false)
    INTO v_enabled
  FROM public.cloud_api_planes p
  WHERE p.plan_tier = v_tier
  LIMIT 1;

  IF coalesce(v_enabled, false) = false THEN
    IF TG_OP = 'UPDATE'
       AND coalesce(NEW.is_active, false) = false
       AND NEW.key_hash IS NOT DISTINCT FROM OLD.key_hash
       AND NEW.api_key IS NOT DISTINCT FROM OLD.api_key THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Cloud API requiere un plan de pago activo (Plus, Plus+, Pro o Pro+).';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_cloud_api_claves_plan_tier
  ON public.cloud_api_claves;
CREATE TRIGGER trg_enforce_cloud_api_claves_plan_tier
  BEFORE INSERT OR UPDATE ON public.cloud_api_claves
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_cloud_api_claves_plan_tier();

-- 3. Registro de imágenes guardadas en R2 vía Cloud API (contabiliza espacio real en bytes)
CREATE TABLE IF NOT EXISTS public.cloud_api_imagenes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  r2_key text NOT NULL UNIQUE,
  public_url text NOT NULL,
  mime_type text NOT NULL DEFAULT 'image/webp',
  width integer NOT NULL DEFAULT 0 CHECK (width >= 0),
  height integer NOT NULL DEFAULT 0 CHECK (height >= 0),
  bytes_before bigint NOT NULL DEFAULT 0 CHECK (bytes_before >= 0),
  bytes_after bigint NOT NULL CHECK (bytes_after >= 0),
  savings_percent numeric(5,2) NOT NULL DEFAULT 0,
  replaced_from_id uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cloud_api_imagenes_key_chk
    CHECK (r2_key LIKE 'media-api/%' AND r2_key LIKE '%.webp')
);

CREATE INDEX IF NOT EXISTS idx_cloud_api_imagenes_user_created
  ON public.cloud_api_imagenes (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_cloud_api_imagenes_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cloud_api_imagenes_updated_at
  ON public.cloud_api_imagenes;
CREATE TRIGGER trg_cloud_api_imagenes_updated_at
  BEFORE UPDATE ON public.cloud_api_imagenes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_cloud_api_imagenes_updated_at();

ALTER TABLE public.cloud_api_imagenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cloud_api_imagenes FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.cloud_api_imagenes FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.cloud_api_imagenes TO authenticated;

DROP POLICY IF EXISTS "cloud_api_imagenes_select_own" ON public.cloud_api_imagenes;
CREATE POLICY "cloud_api_imagenes_select_own"
  ON public.cloud_api_imagenes
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "cloud_api_imagenes_delete_own" ON public.cloud_api_imagenes;
CREATE POLICY "cloud_api_imagenes_delete_own"
  ON public.cloud_api_imagenes
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Publicación en Realtime para futuras actualizaciones en vivo del panel de uso
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.cloud_api_imagenes;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    WHEN OTHERS THEN
      NULL;
    END;
  END IF;
END;
$$;

-- 4. Helper para resolver límites exactos de Cloud API según el plan de la cuenta
CREATE OR REPLACE FUNCTION public.get_cloud_api_plan_limits(p_user_id uuid)
RETURNS public.cloud_api_planes
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_tier text := 'free';
  v_plan public.cloud_api_planes%ROWTYPE;
BEGIN
  v_tier := coalesce(public.resolve_user_plan_tier(p_user_id), 'free');
  SELECT *
    INTO v_plan
  FROM public.cloud_api_planes
  WHERE plan_tier = v_tier
  LIMIT 1;

  IF v_plan.plan_tier IS NULL THEN
    SELECT *
      INTO v_plan
    FROM public.cloud_api_planes
    WHERE plan_tier = 'free'
    LIMIT 1;
  END IF;

  RETURN v_plan;
END;
$$;

REVOKE ALL ON FUNCTION public.get_cloud_api_plan_limits(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_cloud_api_plan_limits(uuid) TO service_role;

-- 5. Consultar uso y límites propios (listo para interfaz futura y verificación)
CREATE OR REPLACE FUNCTION public.get_my_cloud_api_usage()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_plan public.cloud_api_planes%ROWTYPE;
  v_clave public.cloud_api_claves%ROWTYPE;
  v_month text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM');
  v_storage_used bigint := 0;
  v_images_count integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 401, 'error', 'No autorizado');
  END IF;

  v_plan := public.get_cloud_api_plan_limits(v_uid);

  SELECT *
    INTO v_clave
  FROM public.cloud_api_claves
  WHERE user_id = v_uid
  LIMIT 1;

  SELECT
    COALESCE(SUM(bytes_after), 0)::bigint,
    COUNT(*)::integer
    INTO v_storage_used, v_images_count
  FROM public.cloud_api_imagenes
  WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'ok', true,
    'plan_tier', v_plan.plan_tier,
    'display_name', v_plan.display_name,
    'cloud_api_enabled', v_plan.cloud_api_enabled,
    'storage_used_bytes', v_storage_used,
    'storage_limit_bytes', v_plan.storage_limit_bytes,
    'max_file_bytes', v_plan.max_file_bytes,
    'compressions_month', CASE
      WHEN v_clave.compressions_month_key = v_month
        THEN GREATEST(0, coalesce(v_clave.compressions_month, 0))
      ELSE 0
    END,
    'compressions_total', GREATEST(0, coalesce(v_clave.compressions_total, 0)),
    'monthly_compressions_limit', v_plan.monthly_compressions_limit,
    'per_minute_limit', v_plan.per_minute_limit,
    'images_count', v_images_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_cloud_api_usage() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_cloud_api_usage() TO authenticated;

-- 6. Eliminar imagen propia por ID (libera MB al instante; devuelve r2_key para borrar de Cloudflare R2)
CREATE OR REPLACE FUNCTION public.delete_my_cloud_api_image(p_image_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_deleted public.cloud_api_imagenes%ROWTYPE;
  v_storage_used bigint := 0;
  v_plan public.cloud_api_planes%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 401, 'error', 'No autorizado');
  END IF;

  IF p_image_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 400, 'error', 'Identificador de imagen requerido.');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text, 91));

  DELETE FROM public.cloud_api_imagenes
  WHERE id = p_image_id
    AND user_id = v_uid
  RETURNING *
    INTO v_deleted;

  IF v_deleted.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 404, 'error', 'Imagen no encontrada en tu cuenta.');
  END IF;

  v_plan := public.get_cloud_api_plan_limits(v_uid);

  SELECT COALESCE(SUM(bytes_after), 0)::bigint
    INTO v_storage_used
  FROM public.cloud_api_imagenes
  WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'ok', true,
    'status', 200,
    'deleted_id', v_deleted.id::text,
    'deleted_r2_key', v_deleted.r2_key,
    'freed_bytes', v_deleted.bytes_after,
    'storage_used_bytes', v_storage_used,
    'storage_limit_bytes', v_plan.storage_limit_bytes
  );
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_cloud_api_image(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_cloud_api_image(uuid) TO authenticated;

-- 7. Variante server-side para eliminar por API Key (por id o r2_key)
CREATE OR REPLACE FUNCTION public.delete_cloud_api_image(
  p_user_id uuid,
  p_image_id uuid DEFAULT NULL,
  p_r2_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_clean_key text := trim(coalesce(p_r2_key, ''));
  v_deleted public.cloud_api_imagenes%ROWTYPE;
  v_storage_used bigint := 0;
  v_plan public.cloud_api_planes%ROWTYPE;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 400, 'error', 'p_user_id requerido.');
  END IF;

  IF p_image_id IS NULL AND v_clean_key = '' THEN
    RETURN jsonb_build_object('ok', false, 'status', 400, 'error', 'Envía imageId o r2Key para eliminar.');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 91));

  DELETE FROM public.cloud_api_imagenes
  WHERE user_id = p_user_id
    AND (
      (p_image_id IS NOT NULL AND id = p_image_id)
      OR (v_clean_key <> '' AND r2_key = v_clean_key)
    )
  RETURNING *
    INTO v_deleted;

  IF v_deleted.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 404, 'error', 'Imagen no encontrada en tu cuenta.');
  END IF;

  v_plan := public.get_cloud_api_plan_limits(p_user_id);

  SELECT COALESCE(SUM(bytes_after), 0)::bigint
    INTO v_storage_used
  FROM public.cloud_api_imagenes
  WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'status', 200,
    'deleted_id', v_deleted.id::text,
    'deleted_r2_key', v_deleted.r2_key,
    'freed_bytes', v_deleted.bytes_after,
    'storage_used_bytes', v_storage_used,
    'storage_limit_bytes', v_plan.storage_limit_bytes
  );
END;
$$;

REVOKE ALL ON FUNCTION public.delete_cloud_api_image(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_cloud_api_image(uuid, uuid, text) TO service_role;

-- 8. Pre-autorización atómica antes de llamar a Vercel (plan, peso máx, compresiones/mes, ritmo/min y espacio R2)
CREATE OR REPLACE FUNCTION public.authorize_cloud_api_request_by_key_hash(
  p_key_hash text,
  p_mode text DEFAULT 'binary',
  p_input_bytes bigint DEFAULT 0,
  p_replace_image_id uuid DEFAULT NULL,
  p_replace_r2_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_key_row public.cloud_api_claves%ROWTYPE;
  v_plan public.cloud_api_planes%ROWTYPE;
  v_now timestamptz := clock_timestamp();
  v_month text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM');
  v_mode text := CASE WHEN lower(trim(coalesce(p_mode, 'binary'))) IN ('r2', 'url', 'store') THEN 'r2' ELSE 'binary' END;
  v_recent timestamptz[] := '{}'::timestamptz[];
  v_used_month integer := 0;
  v_storage_used bigint := 0;
  v_replace_row public.cloud_api_imagenes%ROWTYPE;
  v_clean_replace_key text := trim(coalesce(p_replace_r2_key, ''));
  v_effective_used bigint := 0;
BEGIN
  IF coalesce(trim(p_key_hash), '') = '' THEN
    RETURN jsonb_build_object('ok', false, 'status', 401, 'error', 'Clave de Cloud API inválida.');
  END IF;

  SELECT *
    INTO v_key_row
  FROM public.cloud_api_claves
  WHERE key_hash = trim(p_key_hash)
    AND is_active = true
  LIMIT 1;

  IF v_key_row.user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 401, 'error', 'Clave de Cloud API inválida o rotada.');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_key_row.user_id::text, 91));
  v_now := clock_timestamp();
  v_month := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM');

  v_plan := public.get_cloud_api_plan_limits(v_key_row.user_id);

  IF coalesce(v_plan.cloud_api_enabled, false) = false THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 403,
      'plan_tier', v_plan.plan_tier,
      'error', 'Cloud API es una función premium disponible desde el plan Plus.'
    );
  END IF;

  IF p_input_bytes IS NOT NULL AND p_input_bytes > v_plan.max_file_bytes THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 413,
      'max_file_bytes', v_plan.max_file_bytes,
      'error', format(
        'Tu plan %s permite imágenes de hasta %s MB por petición.',
        v_plan.display_name,
        round((v_plan.max_file_bytes::numeric / 1048576.0), 1)
      )
    );
  END IF;

  -- Ritmo por minuto
  SELECT COALESCE(array_agg(t ORDER BY t), '{}'::timestamptz[])
    INTO v_recent
  FROM unnest(COALESCE(v_key_row.recent_request_timestamps, '{}'::timestamptz[])) AS t
  WHERE t > (v_now - interval '60 seconds');

  IF COALESCE(array_length(v_recent, 1), 0) >= v_plan.per_minute_limit THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'retry_after_seconds', 15,
      'error', format(
        'Límite de ritmo alcanzado: tu plan %s permite hasta %s peticiones por minuto.',
        v_plan.display_name,
        v_plan.per_minute_limit
      )
    );
  END IF;

  -- Compresiones del mes
  v_used_month := CASE
    WHEN v_key_row.compressions_month_key = v_month
      THEN GREATEST(0, coalesce(v_key_row.compressions_month, 0))
    ELSE 0
  END;

  IF v_used_month >= v_plan.monthly_compressions_limit THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 429,
      'compressions_month', v_used_month,
      'monthly_compressions_limit', v_plan.monthly_compressions_limit,
      'error', format(
        'Alcanzaste las %s compresiones mensuales de tu plan %s.',
        v_plan.monthly_compressions_limit,
        v_plan.display_name
      )
    );
  END IF;

  SELECT COALESCE(SUM(bytes_after), 0)::bigint
    INTO v_storage_used
  FROM public.cloud_api_imagenes
  WHERE user_id = v_key_row.user_id;

  IF v_mode = 'r2' THEN
    IF p_replace_image_id IS NOT NULL OR v_clean_replace_key <> '' THEN
      SELECT *
        INTO v_replace_row
      FROM public.cloud_api_imagenes
      WHERE user_id = v_key_row.user_id
        AND (
          (p_replace_image_id IS NOT NULL AND id = p_replace_image_id)
          OR (v_clean_replace_key <> '' AND r2_key = v_clean_replace_key)
        )
      LIMIT 1;

      IF v_replace_row.id IS NULL THEN
        RETURN jsonb_build_object(
          'ok', false,
          'status', 404,
          'error', 'La imagen a reemplazar no existe en tu cuenta.'
        );
      END IF;
    END IF;

    v_effective_used := GREATEST(0, v_storage_used - coalesce(v_replace_row.bytes_after, 0));
    IF v_effective_used >= v_plan.storage_limit_bytes THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 413,
        'code', 'STORAGE_LIMIT_REACHED',
        'storage_used_bytes', v_storage_used,
        'storage_limit_bytes', v_plan.storage_limit_bytes,
        'error', format(
          'Almacenamiento lleno en tu plan %s. Elimina imágenes o reemplaza una existente para liberar espacio.',
          v_plan.display_name
        )
      );
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'status', 200,
    'user_id', v_key_row.user_id::text,
    'plan_tier', v_plan.plan_tier,
    'display_name', v_plan.display_name,
    'storage_used_bytes', v_storage_used,
    'storage_limit_bytes', v_plan.storage_limit_bytes,
    'max_file_bytes', v_plan.max_file_bytes,
    'compressions_month', v_used_month,
    'monthly_compressions_limit', v_plan.monthly_compressions_limit,
    'per_minute_limit', v_plan.per_minute_limit,
    'replace_target_id', CASE WHEN v_replace_row.id IS NOT NULL THEN v_replace_row.id::text ELSE NULL END,
    'replace_old_r2_key', v_replace_row.r2_key,
    'replace_old_bytes', coalesce(v_replace_row.bytes_after, 0)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.authorize_cloud_api_request_by_key_hash(text, text, bigint, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.authorize_cloud_api_request_by_key_hash(text, text, bigint, uuid, text) TO service_role;

-- 9. Registra la compresión completada y guarda o reemplaza el registro de imagen en R2
CREATE OR REPLACE FUNCTION public.record_cloud_api_compression_result(
  p_user_id uuid,
  p_mode text DEFAULT 'binary',
  p_r2_key text DEFAULT NULL,
  p_public_url text DEFAULT NULL,
  p_width integer DEFAULT 0,
  p_height integer DEFAULT 0,
  p_bytes_before bigint DEFAULT 0,
  p_bytes_after bigint DEFAULT 0,
  p_savings_percent numeric DEFAULT 0,
  p_replace_image_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_plan public.cloud_api_planes%ROWTYPE;
  v_now timestamptz := clock_timestamp();
  v_month text := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM');
  v_mode text := CASE WHEN lower(trim(coalesce(p_mode, 'binary'))) IN ('r2', 'url', 'store') THEN 'r2' ELSE 'binary' END;
  v_clean_key text := trim(coalesce(p_r2_key, ''));
  v_clean_url text := trim(coalesce(p_public_url, ''));
  v_recent timestamptz[] := '{}'::timestamptz[];
  v_key_row public.cloud_api_claves%ROWTYPE;
  v_storage_used bigint := 0;
  v_replaced public.cloud_api_imagenes%ROWTYPE;
  v_inserted_id uuid := NULL;
  v_new_bytes bigint := GREATEST(0, coalesce(p_bytes_after, 0));
  v_projected bigint := 0;
  v_next_month integer := 0;
  v_next_total integer := 0;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'status', 400, 'error', 'p_user_id requerido.');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 91));
  v_now := clock_timestamp();
  v_month := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM');

  v_plan := public.get_cloud_api_plan_limits(p_user_id);

  SELECT COALESCE(SUM(bytes_after), 0)::bigint
    INTO v_storage_used
  FROM public.cloud_api_imagenes
  WHERE user_id = p_user_id;

  IF v_mode = 'r2' THEN
    IF v_clean_key = '' OR v_clean_url = '' THEN
      RETURN jsonb_build_object('ok', false, 'status', 400, 'error', 'r2_key y public_url requeridos en modo R2.');
    END IF;

    IF p_replace_image_id IS NOT NULL THEN
      SELECT *
        INTO v_replaced
      FROM public.cloud_api_imagenes
      WHERE id = p_replace_image_id
        AND user_id = p_user_id
      LIMIT 1;
    END IF;

    v_projected := GREATEST(0, v_storage_used - coalesce(v_replaced.bytes_after, 0)) + v_new_bytes;
    IF v_projected > v_plan.storage_limit_bytes THEN
      RETURN jsonb_build_object(
        'ok', false,
        'status', 413,
        'code', 'STORAGE_LIMIT_REACHED',
        'storage_used_bytes', v_storage_used,
        'storage_limit_bytes', v_plan.storage_limit_bytes,
        'error', 'Esta imagen supera el almacenamiento restante de tu plan.'
      );
    END IF;

    IF v_replaced.id IS NOT NULL THEN
      DELETE FROM public.cloud_api_imagenes
      WHERE id = v_replaced.id
        AND user_id = p_user_id;
    END IF;

    INSERT INTO public.cloud_api_imagenes (
      user_id,
      r2_key,
      public_url,
      mime_type,
      width,
      height,
      bytes_before,
      bytes_after,
      savings_percent,
      replaced_from_id
    )
    VALUES (
      p_user_id,
      v_clean_key,
      v_clean_url,
      'image/webp',
      GREATEST(0, coalesce(p_width, 0)),
      GREATEST(0, coalesce(p_height, 0)),
      GREATEST(0, coalesce(p_bytes_before, 0)),
      v_new_bytes,
      GREATEST(0, LEAST(100, coalesce(p_savings_percent, 0))),
      v_replaced.id
    )
    RETURNING id
      INTO v_inserted_id;
  END IF;

  SELECT *
    INTO v_key_row
  FROM public.cloud_api_claves
  WHERE user_id = p_user_id
  LIMIT 1;

  IF v_key_row.user_id IS NOT NULL THEN
    SELECT COALESCE(array_agg(t ORDER BY t), '{}'::timestamptz[])
      INTO v_recent
    FROM unnest(COALESCE(v_key_row.recent_request_timestamps, '{}'::timestamptz[])) AS t
    WHERE t > (v_now - interval '60 seconds');
    v_recent := array_append(v_recent, v_now);

    UPDATE public.cloud_api_claves
    SET
      compressions_total = COALESCE(compressions_total, 0) + 1,
      compressions_month_key = v_month,
      compressions_month = CASE
        WHEN compressions_month_key = v_month
          THEN COALESCE(compressions_month, 0) + 1
        ELSE 1
      END,
      recent_request_timestamps = v_recent,
      last_used_at = v_now
    WHERE user_id = p_user_id
    RETURNING compressions_month, compressions_total
      INTO v_next_month, v_next_total;
  END IF;

  SELECT COALESCE(SUM(bytes_after), 0)::bigint
    INTO v_storage_used
  FROM public.cloud_api_imagenes
  WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'status', 200,
    'image_id', CASE WHEN v_inserted_id IS NOT NULL THEN v_inserted_id::text ELSE NULL END,
    'replaced_r2_key', v_replaced.r2_key,
    'storage_used_bytes', v_storage_used,
    'storage_limit_bytes', v_plan.storage_limit_bytes,
    'compressions_month', coalesce(v_next_month, 0),
    'compressions_total', coalesce(v_next_total, 0),
    'monthly_compressions_limit', v_plan.monthly_compressions_limit
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_cloud_api_compression_result(uuid, text, text, text, integer, integer, bigint, bigint, numeric, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_cloud_api_compression_result(uuid, text, text, text, integer, integer, bigint, bigint, numeric, uuid) TO service_role;
