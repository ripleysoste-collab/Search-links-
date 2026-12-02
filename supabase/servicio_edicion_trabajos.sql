-- Search Link · Edición de imágenes en segundo plano
-- Ejecutar este script en Supabase -> SQL Editor.
-- Guarda por cuenta, servicio y producto el estado del proceso en segundo plano
-- (amarillo, verde, azul, zapote, completado o bloqueado por políticas)
-- y recuerda si el usuario ya vio el chulito verde o la X (seen_at).

CREATE TABLE IF NOT EXISTS public.servicio_edicion_trabajos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  servicio_id uuid NOT NULL REFERENCES public.servicios(id) ON DELETE CASCADE,
  product_id text NOT NULL,
  product_position integer NULL,
  source_type text NOT NULL CHECK (source_type IN ('storage', 'url')),
  stage text NOT NULL CHECK (
    stage IN (
      'yellow_uploading_r2',
      'green_r2_url',
      'blue_rendering',
      'orange_mapping',
      'completed',
      'policy_blocked',
      'failed'
    )
  ),
  old_image_url text NOT NULL DEFAULT '',
  old_r2_key text NULL,
  new_image_url text NULL,
  new_r2_key text NULL,
  mapped_nombre text NULL,
  mapped_categoria text NULL,
  mapped_descripcion text NULL,
  error_message text NULL,
  policy_blocked boolean NOT NULL DEFAULT false,
  seen_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_servicio_edicion_trabajos_user_service
  ON public.servicio_edicion_trabajos (user_id, servicio_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_servicio_edicion_trabajos_service_product
  ON public.servicio_edicion_trabajos (servicio_id, product_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_servicio_edicion_trabajos_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_servicio_edicion_trabajos_updated_at
  ON public.servicio_edicion_trabajos;
CREATE TRIGGER trg_servicio_edicion_trabajos_updated_at
  BEFORE UPDATE ON public.servicio_edicion_trabajos
  FOR EACH ROW
  EXECUTE FUNCTION public.set_servicio_edicion_trabajos_updated_at();

-- Seguridad estricta: ningún visitante anónimo puede leer o editar trabajos de edición.
ALTER TABLE public.servicio_edicion_trabajos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicio_edicion_trabajos FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.servicio_edicion_trabajos FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.servicio_edicion_trabajos TO authenticated;

DROP POLICY IF EXISTS "servicio_edicion_trabajos_select_own" ON public.servicio_edicion_trabajos;
CREATE POLICY "servicio_edicion_trabajos_select_own"
  ON public.servicio_edicion_trabajos
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "servicio_edicion_trabajos_insert_own" ON public.servicio_edicion_trabajos;
CREATE POLICY "servicio_edicion_trabajos_insert_own"
  ON public.servicio_edicion_trabajos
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

DROP POLICY IF EXISTS "servicio_edicion_trabajos_update_own" ON public.servicio_edicion_trabajos;
CREATE POLICY "servicio_edicion_trabajos_update_own"
  ON public.servicio_edicion_trabajos
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "servicio_edicion_trabajos_delete_own" ON public.servicio_edicion_trabajos;
CREATE POLICY "servicio_edicion_trabajos_delete_own"
  ON public.servicio_edicion_trabajos
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Garantiza que el propietario autenticado pueda actualizar la imagen y metadatos
-- de un producto individual en public.servicio_productos al aprobarse una edición.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.servicio_productos TO authenticated;

DROP POLICY IF EXISTS "servicio_productos_update_own" ON public.servicio_productos;
CREATE POLICY "servicio_productos_update_own"
  ON public.servicio_productos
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
