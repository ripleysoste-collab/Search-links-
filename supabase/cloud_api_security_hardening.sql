-- BotVex / Search Link · Cloud API Security Hardening
-- Idempotente y aditivo. Bloquea que un usuario autenticado pueda reiniciar sus
-- propios contadores de cuota o borrar/recrear su fila en public.cloud_api_claves
-- directamente desde el navegador usando PostgREST.

-- 1. Impide borrar filas de cloud_api_claves directamente desde cuentas autenticadas
--    (evita el truco de borrar y recrear la fila para reiniciar límites mensuales).
REVOKE DELETE ON public.cloud_api_claves FROM authenticated;

-- 2. Trigger de integridad: si una petición viene directamente del rol 'authenticated'
--    (fuera de funciones SECURITY DEFINER del servidor o service_role), impide modificar
--    cualquier contador de consumo, marca de mes, ráfaga por minuto o tamaño almacenado.
CREATE OR REPLACE FUNCTION public.prevent_direct_cloud_api_counter_tampering()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user = 'authenticated' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.storage_used_bytes := 0;
      NEW.compressions_month := 0;
      NEW.compressions_total := 0;
      NEW.compressions_month_key := NULL;
      NEW.recent_request_timestamps := '{}'::timestamptz[];
      NEW.audio_seconds_month := 0;
      NEW.audio_seconds_total := 0;
      NEW.audio_seconds_month_key := NULL;
      NEW.audio_requests_total := 0;
      NEW.audio_recent_request_timestamps := '{}'::timestamptz[];
      NEW.text_tokens_month := 0;
      NEW.text_tokens_total := 0;
      NEW.text_tokens_month_key := NULL;
      NEW.text_requests_total := 0;
      NEW.text_recent_request_timestamps := '{}'::timestamptz[];
      NEW.vision_images_month := 0;
      NEW.vision_images_total := 0;
      NEW.vision_images_month_key := NULL;
      NEW.vision_tokens_month := 0;
      NEW.vision_tokens_total := 0;
      NEW.vision_tokens_month_key := NULL;
      NEW.vision_recent_request_timestamps := '{}'::timestamptz[];
      RETURN NEW;
    END IF;

    IF NEW.storage_used_bytes IS DISTINCT FROM OLD.storage_used_bytes
       OR NEW.compressions_month IS DISTINCT FROM OLD.compressions_month
       OR NEW.compressions_total IS DISTINCT FROM OLD.compressions_total
       OR NEW.compressions_month_key IS DISTINCT FROM OLD.compressions_month_key
       OR NEW.recent_request_timestamps IS DISTINCT FROM OLD.recent_request_timestamps
       OR NEW.audio_seconds_month IS DISTINCT FROM OLD.audio_seconds_month
       OR NEW.audio_seconds_total IS DISTINCT FROM OLD.audio_seconds_total
       OR NEW.audio_seconds_month_key IS DISTINCT FROM OLD.audio_seconds_month_key
       OR NEW.audio_requests_total IS DISTINCT FROM OLD.audio_requests_total
       OR NEW.audio_recent_request_timestamps IS DISTINCT FROM OLD.audio_recent_request_timestamps
       OR NEW.text_tokens_month IS DISTINCT FROM OLD.text_tokens_month
       OR NEW.text_tokens_total IS DISTINCT FROM OLD.text_tokens_total
       OR NEW.text_tokens_month_key IS DISTINCT FROM OLD.text_tokens_month_key
       OR NEW.text_requests_total IS DISTINCT FROM OLD.text_requests_total
       OR NEW.text_recent_request_timestamps IS DISTINCT FROM OLD.text_recent_request_timestamps
       OR NEW.vision_images_month IS DISTINCT FROM OLD.vision_images_month
       OR NEW.vision_images_total IS DISTINCT FROM OLD.vision_images_total
       OR NEW.vision_images_month_key IS DISTINCT FROM OLD.vision_images_month_key
       OR NEW.vision_tokens_month IS DISTINCT FROM OLD.vision_tokens_month
       OR NEW.vision_tokens_total IS DISTINCT FROM OLD.vision_tokens_total
       OR NEW.vision_tokens_month_key IS DISTINCT FROM OLD.vision_tokens_month_key
       OR NEW.vision_recent_request_timestamps IS DISTINCT FROM OLD.vision_recent_request_timestamps THEN
      RAISE EXCEPTION 'No tienes permiso para modificar contadores de uso de Cloud API.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_direct_cloud_api_counter_tampering
  ON public.cloud_api_claves;
CREATE TRIGGER trg_prevent_direct_cloud_api_counter_tampering
  BEFORE INSERT OR UPDATE ON public.cloud_api_claves
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_direct_cloud_api_counter_tampering();
