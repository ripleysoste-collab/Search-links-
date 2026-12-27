-- BotVex / Search Link · Cloud API Bot Instructions (Text Generation)
-- Extensión aditiva e idempotente sobre public.cloud_api_claves.
-- Permite guardar las instrucciones base del bot (rol, tono y precios de productos)
-- hasta un máximo de 1000 caracteres por cuenta, inyectándolas automáticamente en /api/v1/text/chat.

ALTER TABLE public.cloud_api_claves
  ADD COLUMN IF NOT EXISTS bot_instructions text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS bot_instructions_updated_at timestamptz NULL;

-- 1. Consultar las instrucciones guardadas de la cuenta autenticada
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
         bot_instructions_updated_at
    INTO v_row
    FROM public.cloud_api_claves
   WHERE user_id = v_uid;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', true,
      'instructions', '',
      'updated_at', null
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'instructions', COALESCE(v_row.bot_instructions, ''),
    'updated_at', v_row.bot_instructions_updated_at
  );
END;
$$;

-- 2. Guardar o actualizar las instrucciones del bot (máximo 1000 caracteres)
CREATE OR REPLACE FUNCTION public.save_my_cloud_api_bot_instructions(
  p_instructions text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean text := trim(replace(COALESCE(p_instructions, ''), chr(0), ''));
  v_now timestamptz := now();
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 401,
      'error', 'Inicia sesión para continuar.'
    );
  END IF;

  IF char_length(v_clean) > 1000 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'status', 400,
      'code', 'instructions_too_long',
      'error', 'Las instrucciones del bot no pueden superar los 1000 caracteres.'
    );
  END IF;

  UPDATE public.cloud_api_claves
     SET bot_instructions = v_clean,
         bot_instructions_updated_at = v_now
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
    'instructions', v_clean,
    'updated_at', v_now
  );
END;
$$;

-- 3. Lectura interna desde el servidor para inyectar en /api/v1/text/chat
CREATE OR REPLACE FUNCTION public.get_cloud_api_bot_instructions_by_user_id(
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
    RETURN jsonb_build_object('ok', true, 'instructions', '');
  END IF;

  SELECT COALESCE(bot_instructions, '')
    INTO v_text
    FROM public.cloud_api_claves
   WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'instructions', COALESCE(v_text, '')
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_cloud_api_bot_instructions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_cloud_api_bot_instructions() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.save_my_cloud_api_bot_instructions(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_my_cloud_api_bot_instructions(text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_cloud_api_bot_instructions_by_user_id(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_cloud_api_bot_instructions_by_user_id(uuid) TO service_role;
