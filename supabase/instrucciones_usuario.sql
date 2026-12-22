-- BotVex API · Instrucciones personalizadas del usuario para el motor visual multiagente
-- Ejecutar este script en Supabase -> SQL Editor (idempotente).

CREATE TABLE IF NOT EXISTS public.instrucciones_usuario (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  texto text NOT NULL CHECK (char_length(texto) >= 100 AND char_length(texto) <= 1000),
  pais_codigo text NULL CHECK (pais_codigo IS NULL OR pais_codigo ~ '^[A-Z]{2}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_instrucciones_usuario_user_created
  ON public.instrucciones_usuario (user_id, created_at ASC);

-- Seguridad estricta: el acceso se realiza desde el servidor autenticado.
ALTER TABLE public.instrucciones_usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instrucciones_usuario FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.instrucciones_usuario FROM PUBLIC, anon, authenticated;

-- Límite máximo estricto de 10 instrucciones por cuenta sin importar el plan.
CREATE OR REPLACE FUNCTION public.enforce_instrucciones_usuario_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer := 0;
BEGIN
  SELECT count(*)
    INTO v_count
    FROM public.instrucciones_usuario
   WHERE user_id = NEW.user_id;

  IF v_count >= 10 THEN
    RAISE EXCEPTION 'Límite máximo de 10 instrucciones por cuenta alcanzado.'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_instrucciones_usuario_limit ON public.instrucciones_usuario;
CREATE TRIGGER trg_instrucciones_usuario_limit
  BEFORE INSERT ON public.instrucciones_usuario
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_instrucciones_usuario_limit();
