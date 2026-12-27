-- BotVex / Search Link · Cloud API: habilitar prueba en plan Gratuito y ampliar cuotas de audio
-- Extensión aditiva e idempotente sobre public.cloud_api_planes.
-- Mantiene intactos los datos y claves existentes.

UPDATE public.cloud_api_planes
SET cloud_api_enabled = true,
    storage_limit_bytes = CASE plan_tier
      WHEN 'free' THEN 5242880         -- 5 MB R2 (prueba gratuita)
      WHEN 'plus' THEN 52428800        -- 50 MB
      WHEN 'plus_max' THEN 157286400   -- 150 MB
      WHEN 'pro' THEN 524288000        -- 500 MB
      WHEN 'pro_max' THEN 1073741824   -- 1 GB
      ELSE storage_limit_bytes
    END,
    max_file_bytes = CASE plan_tier
      WHEN 'free' THEN 4194304         -- 4 MB máx. por imagen en Gratuito (directo)
      WHEN 'plus' THEN 8388608         -- 8 MB
      WHEN 'plus_max' THEN 12582912    -- 12 MB
      WHEN 'pro' THEN 20971520         -- 20 MB
      WHEN 'pro_max' THEN 20971520     -- 20 MB
      ELSE max_file_bytes
    END,
    monthly_compressions_limit = CASE plan_tier
      WHEN 'free' THEN 20              -- 20 compresiones / mes (prueba gratuita)
      WHEN 'plus' THEN 400
      WHEN 'plus_max' THEN 1200
      WHEN 'pro' THEN 4000
      WHEN 'pro_max' THEN 10000
      ELSE monthly_compressions_limit
    END,
    per_minute_limit = CASE plan_tier
      WHEN 'free' THEN 5               -- 5 req / min en Gratuito
      WHEN 'plus' THEN 15
      WHEN 'plus_max' THEN 30
      WHEN 'pro' THEN 60
      WHEN 'pro_max' THEN 120
      ELSE per_minute_limit
    END,
    audio_enabled = true,
    monthly_audio_seconds_limit = CASE plan_tier
      WHEN 'free' THEN 300             -- 5 minutos / mes (prueba gratuita)
      WHEN 'plus' THEN 10800           -- 3 horas / mes
      WHEN 'plus_max' THEN 28800       -- 8 horas / mes
      WHEN 'pro' THEN 72000            -- 20 horas / mes
      WHEN 'pro_max' THEN 180000       -- 50 horas / mes
      ELSE monthly_audio_seconds_limit
    END,
    max_audio_bytes = CASE plan_tier
      WHEN 'free' THEN 4194304         -- 4 MB máx. por audio en Gratuito (directo)
      WHEN 'plus' THEN 5242880         -- 5 MB
      WHEN 'plus_max' THEN 8388608     -- 8 MB
      WHEN 'pro' THEN 15728640         -- 15 MB
      WHEN 'pro_max' THEN 15728640     -- 15 MB
      ELSE max_audio_bytes
    END,
    max_audio_seconds_per_file = CASE plan_tier
      WHEN 'free' THEN 60              -- 60 s máx. por nota de voz en Gratuito
      WHEN 'plus' THEN 120
      WHEN 'plus_max' THEN 180
      WHEN 'pro' THEN 300
      WHEN 'pro_max' THEN 300
      ELSE max_audio_seconds_per_file
    END,
    audio_per_minute_limit = CASE plan_tier
      WHEN 'free' THEN 5               -- 5 audios / min en Gratuito
      WHEN 'plus' THEN 15
      WHEN 'plus_max' THEN 30
      WHEN 'pro' THEN 60
      WHEN 'pro_max' THEN 120
      ELSE audio_per_minute_limit
    END,
    updated_at = now();
