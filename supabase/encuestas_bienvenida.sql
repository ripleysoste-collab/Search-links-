-- Search Link / BotVex API · Encuesta única de recién llegados (códigos numéricos seriales)
-- Ejecutar este script en Supabase -> SQL Editor (idempotente).

CREATE OR REPLACE FUNCTION public.compute_email_hash(raw_email text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT encode(
    sha256(convert_to(lower(trim(coalesce(raw_email, ''))), 'UTF8')),
    'hex'
  );
$$;

REVOKE ALL ON FUNCTION public.compute_email_hash(text) FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.encuestas_bienvenida (
  email_hash text PRIMARY KEY,
  codigo_p1 smallint NOT NULL CHECK (codigo_p1 BETWEEN 2011 AND 2014),
  codigo_p2 smallint NOT NULL CHECK (codigo_p2 BETWEEN 2021 AND 2024),
  codigo_p3 smallint NOT NULL CHECK (codigo_p3 BETWEEN 2031 AND 2034),
  codigo_p4 smallint NOT NULL CHECK (codigo_p4 BETWEEN 2041 AND 2044),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Seguridad estricta: ningún cliente puede leer o escribir directamente en la tabla.
ALTER TABLE public.encuestas_bienvenida ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.encuestas_bienvenida FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.encuestas_bienvenida FROM PUBLIC, anon, authenticated;

-- 1. Verificar si el correo del usuario autenticado ya respondió la encuesta (una sola vez por correo).
CREATE OR REPLACE FUNCTION public.get_my_welcome_survey_status()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  v_hash text;
  v_exists boolean := false;
BEGIN
  IF v_uid IS NULL OR v_email = '' THEN
    RETURN jsonb_build_object('completed', false);
  END IF;

  v_hash := public.compute_email_hash(v_email);

  SELECT EXISTS (
    SELECT 1
    FROM public.encuestas_bienvenida
    WHERE email_hash = v_hash
  ) INTO v_exists;

  RETURN jsonb_build_object('completed', v_exists);
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_welcome_survey_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_welcome_survey_status() TO authenticated;

-- 2. Guardar exclusivamente los códigos numéricos seriales de las 4 preguntas para este correo.
CREATE OR REPLACE FUNCTION public.submit_my_welcome_survey(
  p_codigo_p1 smallint,
  p_codigo_p2 smallint,
  p_codigo_p3 smallint,
  p_codigo_p4 smallint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  v_hash text;
BEGIN
  IF v_uid IS NULL OR v_email = '' THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  IF p_codigo_p1 NOT BETWEEN 2011 AND 2014 THEN
    RAISE EXCEPTION 'Código P1 inválido';
  END IF;
  IF p_codigo_p2 NOT BETWEEN 2021 AND 2024 THEN
    RAISE EXCEPTION 'Código P2 inválido';
  END IF;
  IF p_codigo_p3 NOT BETWEEN 2031 AND 2034 THEN
    RAISE EXCEPTION 'Código P3 inválido';
  END IF;
  IF p_codigo_p4 NOT BETWEEN 2041 AND 2044 THEN
    RAISE EXCEPTION 'Código P4 inválido';
  END IF;

  v_hash := public.compute_email_hash(v_email);

  INSERT INTO public.encuestas_bienvenida (
    email_hash,
    codigo_p1,
    codigo_p2,
    codigo_p3,
    codigo_p4
  )
  VALUES (
    v_hash,
    p_codigo_p1,
    p_codigo_p2,
    p_codigo_p3,
    p_codigo_p4
  )
  ON CONFLICT (email_hash) DO NOTHING;

  RETURN jsonb_build_object(
    'ok', true,
    'completed', true
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_my_welcome_survey(smallint, smallint, smallint, smallint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_my_welcome_survey(smallint, smallint, smallint, smallint) TO authenticated;
