-- Search Link · Persistencia segura de códigos Telegram, chats activos y cuota diaria IA
-- Ejecutar este script una vez en Supabase -> SQL Editor.
-- Protege contra reinicios o limpieza de RAM en Render sin guardar llaves API reales en texto plano.

CREATE TABLE IF NOT EXISTS public.telegram_bot_codigos (
  start_code text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  servicio_id uuid NULL REFERENCES public.servicios(id) ON DELETE CASCADE,
  service_slug text NULL,
  service_name text NOT NULL DEFAULT 'Catalog',
  organization_name text NOT NULL DEFAULT 'Search Link',
  locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('es', 'en', 'pt')),
  preferred_reply_language text NULL,
  plan_tier text NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'plus', 'plus_max', 'pro', 'pro_max')),
  is_admin_account boolean NOT NULL DEFAULT false,
  fallback_products jsonb NOT NULL DEFAULT '[]'::jsonb,
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  last_used_at timestamptz NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT telegram_bot_codigos_code_fmt_chk
    CHECK (start_code ~ '^sl_[A-Za-z0-9_-]{12,64}$'),
  CONSTRAINT telegram_bot_codigos_fallback_array_chk
    CHECK (jsonb_typeof(fallback_products) = 'array')
);

CREATE INDEX IF NOT EXISTS idx_telegram_bot_codigos_user_created
  ON public.telegram_bot_codigos (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_telegram_bot_codigos_servicio
  ON public.telegram_bot_codigos (servicio_id)
  WHERE servicio_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_telegram_bot_codigos_expires
  ON public.telegram_bot_codigos (expires_at);

ALTER TABLE public.telegram_bot_codigos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_bot_codigos FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.telegram_bot_codigos FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.telegram_bot_codigos TO authenticated;

DROP POLICY IF EXISTS "telegram_bot_codigos_select_own" ON public.telegram_bot_codigos;
CREATE POLICY "telegram_bot_codigos_select_own"
  ON public.telegram_bot_codigos
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Tabla de vínculos activos chat_id de Telegram <-> catálogo
CREATE TABLE IF NOT EXISTS public.telegram_bot_chats (
  chat_id text PRIMARY KEY,
  start_code text NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  servicio_id uuid NULL REFERENCES public.servicios(id) ON DELETE CASCADE,
  service_slug text NULL,
  service_name text NOT NULL DEFAULT 'Catalog',
  organization_name text NOT NULL DEFAULT 'Search Link',
  locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('es', 'en', 'pt')),
  preferred_reply_language text NULL,
  plan_tier text NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'plus', 'plus_max', 'pro', 'pro_max')),
  is_admin_account boolean NOT NULL DEFAULT false,
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  fallback_products jsonb NOT NULL DEFAULT '[]'::jsonb,
  bound_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT telegram_bot_chats_chat_id_nonempty_chk
    CHECK (char_length(trim(chat_id)) BETWEEN 1 AND 64),
  CONSTRAINT telegram_bot_chats_history_array_chk
    CHECK (jsonb_typeof(history) = 'array'),
  CONSTRAINT telegram_bot_chats_fallback_array_chk
    CHECK (jsonb_typeof(fallback_products) = 'array')
);

CREATE INDEX IF NOT EXISTS idx_telegram_bot_chats_user
  ON public.telegram_bot_chats (user_id, last_message_at DESC);

CREATE OR REPLACE FUNCTION public.set_telegram_bot_chats_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_telegram_bot_chats_updated_at ON public.telegram_bot_chats;
CREATE TRIGGER trg_telegram_bot_chats_updated_at
  BEFORE UPDATE ON public.telegram_bot_chats
  FOR EACH ROW
  EXECUTE FUNCTION public.set_telegram_bot_chats_updated_at();

ALTER TABLE public.telegram_bot_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_bot_chats FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.telegram_bot_chats FROM PUBLIC, anon, authenticated;

-- Contadores diarios persistentes para BotVex Asistente (Web + Telegram) por usuario y día UTC
CREATE TABLE IF NOT EXISTS public.botvex_ia_uso_diario (
  actor_id text NOT NULL,
  day_utc text NOT NULL,
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (actor_id, day_utc),
  CONSTRAINT botvex_ia_uso_diario_day_fmt_chk
    CHECK (day_utc ~ '^\d{4}-\d{2}-\d{2}$')
);

ALTER TABLE public.botvex_ia_uso_diario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.botvex_ia_uso_diario FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.botvex_ia_uso_diario FROM PUBLIC, anon, authenticated;

-- Reserva atómica de 1 consulta diaria por actor/día UTC (solo ejecutable por el backend service_role)
CREATE OR REPLACE FUNCTION public.reserve_botvex_daily_usage(
  p_actor_id text,
  p_day_utc text,
  p_min_used integer DEFAULT 0,
  p_limit integer DEFAULT 5
)
RETURNS TABLE(allowed boolean, used_count integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor text := left(trim(coalesce(p_actor_id, '')), 120);
  v_day text := trim(coalesce(p_day_utc, ''));
  v_min integer := GREATEST(0, coalesce(p_min_used, 0));
  v_limit integer := GREATEST(1, coalesce(p_limit, 5));
  v_cur integer := 0;
BEGIN
  IF v_actor = '' OR v_day !~ '^\d{4}-\d{2}-\d{2}$' THEN
    allowed := false;
    used_count := v_limit;
    RETURN NEXT;
    RETURN;
  END IF;

  INSERT INTO public.botvex_ia_uso_diario AS d (actor_id, day_utc, used_count)
  VALUES (v_actor, v_day, v_min)
  ON CONFLICT (actor_id, day_utc) DO UPDATE
    SET used_count = GREATEST(d.used_count, v_min),
        updated_at = now();

  SELECT d.used_count INTO v_cur
  FROM public.botvex_ia_uso_diario d
  WHERE d.actor_id = v_actor AND d.day_utc = v_day
  FOR UPDATE;

  IF v_cur >= v_limit THEN
    allowed := false;
    used_count := v_cur;
    RETURN NEXT;
    RETURN;
  END IF;

  UPDATE public.botvex_ia_uso_diario
  SET used_count = v_cur + 1,
      updated_at = now()
  WHERE actor_id = v_actor AND day_utc = v_day
  RETURNING public.botvex_ia_uso_diario.used_count INTO v_cur;

  allowed := true;
  used_count := v_cur;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_botvex_daily_usage(text, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_botvex_daily_usage(text, text, integer, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.release_botvex_daily_usage(
  p_actor_id text,
  p_day_utc text
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.botvex_ia_uso_diario
  SET used_count = GREATEST(0, used_count - 1),
      updated_at = now()
  WHERE actor_id = left(trim(coalesce(p_actor_id, '')), 120)
    AND day_utc = trim(coalesce(p_day_utc, ''));
$$;

REVOKE ALL ON FUNCTION public.release_botvex_daily_usage(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_botvex_daily_usage(text, text) TO service_role;
