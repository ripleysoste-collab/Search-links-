BotVex API — Servicio externo de compresión WebP (AWS Lambda Web Function)
==========================================================================

1. Sube este archivo .zip a tu función web `botvex-compress` en AWS Lambda.
   - Runtime recomendado: Node.js 22.x (Arquitectura: x86_64)
   - Memoria recomendada: 1024 MB o 1536 MB
   - Timeout recomendado: 30 segundos

2. Configura estas variables de entorno en AWS Lambda (Configuración -> Variables de entorno):

   Obligatoria:
   - BOTVEX_LAMBDA_SECRET   (clave privada aleatoria larga; debe coincidir con la que pondrás en Render)

   Opcionales (solo si usas mode: "r2" para guardar directo en Cloudflare R2):
   - R2_ACCOUNT_ID          (o R2_ENDPOINT)
   - R2_BUCKET
   - R2_ACCESS_KEY_ID
   - R2_SECRET_ACCESS_KEY
   - R2_PUBLIC_BASE_URL

3. Endpoints disponibles:
   - GET  /health    -> verifica que la función está activa
   - POST /compress  -> requiere cabeceras HMAC-SHA256:
                        X-BotVex-Timestamp (unix segundos)
                        X-BotVex-Signature = hex(HMAC_SHA256(BOTVEX_LAMBDA_SECRET, timestamp + "." + rawBody))
