-- Search Link · Cuota de imágenes en tiempo real por cuenta
-- Ejecutar este script una sola vez en Supabase -> SQL Editor.
-- Registra de forma persistente:
--   1. images_consumed_total: total de imágenes consumidas por la cuenta (se sincroniza al crear, mapear, borrar o purgar).
--   2. edits_total: total histórico acumulado de ediciones de imagen válidas realizadas (nunca se reinicia ni cambia los límites diarios/mensuales).

CREATE TABLE IF NOT EXISTS public.cuenta_cuota_contadores (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  images_consumed_total integer NOT NULL DEFAULT 0 CHECK (images_consumed_total >= 0),
  edits_total integer NOT NULL DEFAULT 0 CHECK (edits_total >= 0),
  edits_month_key text NULL,
  edits_month integer NOT NULL DEFAULT 0 CHECK (edits_month >= 0),
  edits_day_key text NULL,
  edits_day integer NOT NULL DEFAULT 0 CHECK (edits_day >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.set_cuenta_cuota_contadores_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cuenta_cuota_contadores_updated_at
  ON public.cuenta_cuota_contadores;
CREATE TRIGGER trg_cuenta_cuota_contadores_updated_at
  BEFORE UPDATE ON public.cuenta_cuota_contadores
  FOR EACH ROW
  EXECUTE FUNCTION public.set_cuenta_cuota_contadores_updated_at();

-- Seguridad estricta: ningún cliente anónimo puede consultar ni alterar cuotas.
-- Cada cuenta autenticada solo puede leer su propia fila (los cambios pasan por RPC SECURITY DEFINER).
ALTER TABLE public.cuenta_cuota_contadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cuenta_cuota_contadores FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.cuenta_cuota_contadores FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.cuenta_cuota_contadores TO authenticated;

DROP POLICY IF EXISTS "cuenta_cuota_contadores_select_own"
  ON public.cuenta_cuota_contadores;
CREATE POLICY "cuenta_cuota_contadores_select_own"
  ON public.cuenta_cuota_contadores
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Publicación en Supabase Realtime para actualizar la interfaz de Cuota de imágenes en vivo
ALTER TABLE public.cuenta_cuota_contadores REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.cuenta_cuota_contadores;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    WHEN OTHERS THEN
      NULL;
    END;
  END IF;
END;
$$;

-- Helper interno: calcula el histórico base de ediciones válidas registradas en trabajos
CREATE OR REPLACE FUNCTION public.compute_user_historical_edits_count(p_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (
      SELECT COUNT(*)::integer
      FROM public.servicio_edicion_trabajos j
      WHERE j.user_id = p_user_id
        AND j.stage NOT IN ('failed', 'policy_blocked')
    ),
    0
  );
$$;

REVOKE ALL ON FUNCTION public.compute_user_historical_edits_count(uuid) FROM PUBLIC, anon, authenticated;

-- 1. Consultar contadores de cuota de la cuenta autenticada
CREATE OR REPLACE FUNCTION public.get_my_account_quota_counters()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.cuenta_cuota_contadores%ROWTYPE;
  v_has_row boolean := false;
  v_month text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM');
  v_day text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD');
  v_jobs_total integer := 0;
  v_sum_items integer := 0;
  v_count_prods integer := 0;
  v_active_images integer := 0;
  v_carried_free integer := 0;
  v_email text := '';
  v_raw_plan text := '';
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object(
      'images_consumed_total', 0,
      'edits_total', 0,
      'edits_month', 0,
      'edits_day', 0
    );
  END IF;

  SELECT *
    INTO v_row
  FROM public.cuenta_cuota_contadores
  WHERE user_id = v_uid;
  v_has_row := FOUND;

  v_jobs_total := public.compute_user_historical_edits_count(v_uid);

  IF NOT v_has_row THEN
    SELECT COALESCE(SUM(GREATEST(item_count, 0)), 0)::integer
      INTO v_sum_items
    FROM public.servicios
    WHERE user_id = v_uid;

    SELECT COUNT(*)::integer
      INTO v_count_prods
    FROM public.servicio_productos p
    WHERE p.user_id = v_uid;

    v_active_images := GREATEST(v_sum_items, v_count_prods);

    SELECT
      lower(trim(coalesce(u.email, ''))),
      lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', '')))
      INTO v_email, v_raw_plan
    FROM auth.users u
    WHERE u.id = v_uid
    LIMIT 1;

    IF (v_raw_plan = '' OR v_raw_plan IN ('free', 'gratuito')) AND to_regclass('public.uso_historico_cuentas') IS NOT NULL AND v_email <> '' THEN
      SELECT COALESCE(MAX(free_images_used), 0)::integer
        INTO v_carried_free
      FROM public.uso_historico_cuentas
      WHERE email_hash = public.compute_email_hash(v_email);
    END IF;

    RETURN jsonb_build_object(
      'images_consumed_total', GREATEST(0, v_active_images + v_carried_free),
      'edits_total', GREATEST(0, v_jobs_total),
      'edits_month', 0,
      'edits_day', 0
    );
  END IF;

  RETURN jsonb_build_object(
    'images_consumed_total', GREATEST(0, coalesce(v_row.images_consumed_total, 0)),
    'edits_total', GREATEST(coalesce(v_row.edits_total, 0), v_jobs_total),
    'edits_month',
      CASE
        WHEN v_row.edits_month_key = v_month
          THEN GREATEST(0, coalesce(v_row.edits_month, 0))
        ELSE 0
      END,
    'edits_day',
      CASE
        WHEN v_row.edits_day_key = v_day
          THEN GREATEST(0, coalesce(v_row.edits_day, 0))
        ELSE 0
      END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_account_quota_counters() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_account_quota_counters() TO authenticated;

-- 2. Sincronizar el total consumido de imágenes de la cuenta autenticada (dispara Realtime)
--    Recalcula autoritativamente el total mínimo desde la BD para impedir manipulación a la baja vía RPC directa.
CREATE OR REPLACE FUNCTION public.sync_my_quota_images_total(
  p_images_consumed integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_requested integer := GREATEST(0, coalesce(p_images_consumed, 0));
  v_sum_items integer := 0;
  v_count_prods integer := 0;
  v_active_images integer := 0;
  v_carried_free integer := 0;
  v_email text := '';
  v_raw_plan text := '';
  v_authoritative integer := 0;
  v_consumed integer := 0;
  v_base_edits integer := 0;
  v_next_images integer := 0;
  v_next_edits integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  SELECT COALESCE(SUM(GREATEST(item_count, 0)), 0)::integer
    INTO v_sum_items
  FROM public.servicios
  WHERE user_id = v_uid;

  SELECT COUNT(*)::integer
    INTO v_count_prods
  FROM public.servicio_productos p
  WHERE p.user_id = v_uid;

  v_active_images := GREATEST(v_sum_items, v_count_prods);

  SELECT
    lower(trim(coalesce(u.email, ''))),
    lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', '')))
    INTO v_email, v_raw_plan
  FROM auth.users u
  WHERE u.id = v_uid
  LIMIT 1;

  IF (v_raw_plan = '' OR v_raw_plan IN ('free', 'gratuito'))
     AND to_regclass('public.uso_historico_cuentas') IS NOT NULL
     AND v_email <> '' THEN
    SELECT COALESCE(MAX(free_images_used), 0)::integer
      INTO v_carried_free
    FROM public.uso_historico_cuentas
    WHERE email_hash = public.compute_email_hash(v_email);
  END IF;

  v_authoritative := GREATEST(0, v_active_images + v_carried_free);
  v_consumed := GREATEST(v_authoritative, v_requested);
  v_base_edits := public.compute_user_historical_edits_count(v_uid);

  INSERT INTO public.cuenta_cuota_contadores AS c (
    user_id,
    images_consumed_total,
    edits_total
  )
  VALUES (
    v_uid,
    v_consumed,
    v_base_edits
  )
  ON CONFLICT (user_id) DO UPDATE
    SET images_consumed_total = EXCLUDED.images_consumed_total,
        edits_total = GREATEST(c.edits_total, EXCLUDED.edits_total)
  RETURNING images_consumed_total, edits_total
    INTO v_next_images, v_next_edits;

  RETURN jsonb_build_object(
    'ok', true,
    'images_consumed_total', v_next_images,
    'edits_total', v_next_edits
  );
END;
$$;

REVOKE ALL ON FUNCTION public.sync_my_quota_images_total(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sync_my_quota_images_total(integer) TO authenticated;

-- 3. Incrementar el total acumulado histórico de imágenes editadas (para el usuario autenticado)
CREATE OR REPLACE FUNCTION public.record_my_completed_image_edit(
  p_month_key text DEFAULT NULL,
  p_day_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_month text := coalesce(NULLIF(trim(p_month_key), ''), to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM'));
  v_day text := coalesce(NULLIF(trim(p_day_key), ''), to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD'));
  v_base_edits integer := 0;
  v_next_total integer := 0;
  v_next_month integer := 0;
  v_next_day integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  -- Si la fila aún no existía, partimos del histórico previo (-1 antes del actual)
  SELECT GREATEST(0, public.compute_user_historical_edits_count(v_uid) - 1)
    INTO v_base_edits;

  INSERT INTO public.cuenta_cuota_contadores AS c (
    user_id,
    edits_total,
    edits_month_key,
    edits_month,
    edits_day_key,
    edits_day
  )
  VALUES (
    v_uid,
    v_base_edits + 1,
    v_month,
    1,
    v_day,
    1
  )
  ON CONFLICT (user_id) DO UPDATE
    SET edits_total = GREATEST(c.edits_total, v_base_edits) + 1,
        edits_month_key = v_month,
        edits_month =
          CASE
            WHEN c.edits_month_key = v_month
              THEN c.edits_month + 1
            ELSE 1
          END,
        edits_day_key = v_day,
        edits_day =
          CASE
            WHEN c.edits_day_key = v_day
              THEN c.edits_day + 1
            ELSE 1
          END
  RETURNING edits_total, edits_month, edits_day
    INTO v_next_total, v_next_month, v_next_day;

  RETURN jsonb_build_object(
    'ok', true,
    'edits_total', v_next_total,
    'edits_month', v_next_month,
    'edits_day', v_next_day
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_my_completed_image_edit(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_my_completed_image_edit(text, text) TO authenticated;

-- 4. Variante server-side (service_role) para workers en segundo plano
CREATE OR REPLACE FUNCTION public.record_user_completed_image_edit(
  p_user_id uuid,
  p_month_key text DEFAULT NULL,
  p_day_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_month text := coalesce(NULLIF(trim(p_month_key), ''), to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM'));
  v_day text := coalesce(NULLIF(trim(p_day_key), ''), to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD'));
  v_base_edits integer := 0;
  v_next_total integer := 0;
  v_next_month integer := 0;
  v_next_day integer := 0;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id requerido';
  END IF;

  SELECT GREATEST(0, public.compute_user_historical_edits_count(p_user_id) - 1)
    INTO v_base_edits;

  INSERT INTO public.cuenta_cuota_contadores AS c (
    user_id,
    edits_total,
    edits_month_key,
    edits_month,
    edits_day_key,
    edits_day
  )
  VALUES (
    p_user_id,
    v_base_edits + 1,
    v_month,
    1,
    v_day,
    1
  )
  ON CONFLICT (user_id) DO UPDATE
    SET edits_total = GREATEST(c.edits_total, v_base_edits) + 1,
        edits_month_key = v_month,
        edits_month =
          CASE
            WHEN c.edits_month_key = v_month
              THEN c.edits_month + 1
            ELSE 1
          END,
        edits_day_key = v_day,
        edits_day =
          CASE
            WHEN c.edits_day_key = v_day
              THEN c.edits_day + 1
            ELSE 1
          END
  RETURNING edits_total, edits_month, edits_day
    INTO v_next_total, v_next_month, v_next_day;

  RETURN jsonb_build_object(
    'ok', true,
    'edits_total', v_next_total,
    'edits_month', v_next_month,
    'edits_day', v_next_day
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_user_completed_image_edit(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_user_completed_image_edit(uuid, text, text) TO service_role;

-- 5. Backfill inicial idempotente para cuentas ya existentes
INSERT INTO public.cuenta_cuota_contadores AS c (
  user_id,
  images_consumed_total,
  edits_total
)
SELECT
  u.id AS user_id,
  GREATEST(
    0,
    GREATEST(
      COALESCE((SELECT SUM(GREATEST(s.item_count, 0))::integer FROM public.servicios s WHERE s.user_id = u.id), 0),
      COALESCE((SELECT COUNT(*)::integer FROM public.servicio_productos p WHERE p.user_id = u.id), 0)
    ) +
    CASE
      WHEN lower(trim(coalesce(u.raw_app_meta_data ->> 'plan', u.raw_app_meta_data ->> 'tier', ''))) IN ('', 'free', 'gratuito')
        AND to_regclass('public.uso_historico_cuentas') IS NOT NULL
        AND coalesce(u.email, '') <> ''
      THEN COALESCE(
        (
          SELECT MAX(l.free_images_used)::integer
          FROM public.uso_historico_cuentas l
          WHERE l.email_hash = public.compute_email_hash(u.email)
        ),
        0
      )
      ELSE 0
    END
  ) AS images_consumed_total,
  COALESCE(
    (
      SELECT COUNT(*)::integer
      FROM public.servicio_edicion_trabajos j
      WHERE j.user_id = u.id
        AND j.stage NOT IN ('failed', 'policy_blocked')
    ),
    0
  ) AS edits_total
FROM auth.users u
ON CONFLICT (user_id) DO UPDATE
  SET images_consumed_total = EXCLUDED.images_consumed_total,
      edits_total = GREATEST(c.edits_total, EXCLUDED.edits_total);
