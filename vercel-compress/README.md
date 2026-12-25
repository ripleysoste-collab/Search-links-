# BotVex API — Motor de compresión WebP (Vercel)

Microservicio independiente para comprimir imágenes a **WebP** (y opcionalmente subirlas a **Cloudflare R2** devolviendo su URL pública) sin consumir CPU ni RAM de Render.

## Despliegue desde el teléfono (2 minutos)
1. En **Vercel**, toca **Add New → Project**.
2. Selecciona tu repositorio de GitHub de **BotVex API**.
3. En **Root Directory**, escribe: `vercel-compress`
4. En **Environment Variables**, agrega:
   - `BOTVEX_WORKER_SECRET` (obligatoria; clave privada larga compartida con Render)
   - `R2_ACCOUNT_ID` (o `R2_ENDPOINT`)
   - `R2_BUCKET`
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`
   - `R2_PUBLIC_BASE_URL`
5. Toca **Deploy** y luego abre `https://TU-PROYECTO.vercel.app/api/health` para comprobar que responde `ok: true`.

## Flujos soportados (`POST /api/compress`)
- **Envío directo** (fotos ≤ 4 MB en binario o base64 JSON) → siempre comprime a WebP.
- **Envío vía R2 temporal** (`sourceKey: "temp/..."`, hasta 20 MB) → descarga desde R2, siempre comprime a WebP y borra automáticamente el temporal para liberar los GB.
- **Salida `mode: "binary"`**: devuelve el WebP comprimido (JSON base64 o `image/webp` si `Accept: image/webp`).
- **Salida `mode: "r2"`**: guarda únicamente el WebP comprimido en `targetKey` y devuelve la URL pública + métricas de ahorro.
