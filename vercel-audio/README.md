# BotVex API — Motor de transcripción de audio (Vercel)

Microservicio independiente y ultrarrápido para transcribir notas de voz de **WhatsApp, Telegram, Instagram, Messenger, n8n y Make** sin consumir CPU ni RAM de Render ni de `vercel-compress`.

## Despliegue en Vercel (2 minutos)
1. En **Vercel**, toca **Add New → Project**.
2. Selecciona tu repositorio de GitHub de **BotVex API**.
3. En **Root Directory**, escribe: `vercel-audio`
4. En **Environment Variables**, agrega:
   - `BOTVEX_WORKER_SECRET` *(obligatoria — clave privada HMAC-SHA256 compartida con Render)*
   - `OPENROUTER_API_KEY` *(obligatoria — tu clave de OpenRouter)*
   - `GROQ_API_KEY` *(opcional — respaldo ultrarrápido directo con Groq Whisper)*
   - *(Solo si quieres soportar audios > 4 MB vía R2 temporal: `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`)*
5. Toca **Deploy**.
6. Abre `https://TU-PROYECTO.vercel.app/api/health` y comprueba que responde `ok: true`.

## Subdominio profesional en Cloudflare (opcional)
- Para `vercel-audio`: crea el registro `CNAME` `audio` (ej. `audio.botvexapi.com`) apuntando al valor que te indique Vercel en **Settings → Domains** (con el proxy en **DNS only / nube gris** mientras Vercel verifica el SSL).
- Para `vercel-compress`: haz lo mismo con `compress` (ej. `compress.botvexapi.com`).

## Flujos soportados (`POST /api/transcribe`)
- **Envío directo (≤ 4 MB)**: recibe notas de voz OGG/Opus, MP3, M4A, WAV, WebM, FLAC, AAC o AMR en binario o `audioBase64` JSON — **no toca R2**.
- **Envío vía R2 temporal (`sourceKey: "temp-audio/..."`, hasta 15 MB)**: descarga el archivo temporal desde R2, lo transcribe y **lo borra automáticamente** al terminar.
- **Flota con respaldo automático**: intenta primero **Whisper Large V3 Turbo** (`openai/whisper-large-v3-turbo`) y si falla o tarda salta automáticamente a **Whisper Large V3** (`openai/whisper-large-v3`) y **Google Chirp 3** (`google/chirp-3`).
