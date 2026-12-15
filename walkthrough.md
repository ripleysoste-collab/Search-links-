# Pre-Production Audit & Launch Readiness Summary

This document summarizes the pre-production audit of **BotVex API** (`botvexapi.com`) prior to domain acquisition and switching Paddle Billing from sandbox to production.

---

# Security Summary

- **Runtime Parity Across Express & Serverless API Handlers**
  - `/api/chat.ts` now requires a verified Google/Supabase Bearer session (`401` on unauthenticated calls), caps JSON payloads at `128 KB`, applies per-user burst rate limiting (`Retry-After` on `429`), sets `Cache-Control: no-store`, and reserves/releases persistent Supabase daily quotas atomically.
  - `/api/v1/catalog.ts` and `/api/v1/services/[slug].ts` now match `server.ts` by enforcing `enforceTrafficRules: true` (service rate limits, anti-burst, temporary suspend, and Quick Security secret/HMAC verification), supporting `POST` JSON payloads (`64 KB` raw buffer limit), exposing `X-SearchLink-*` CORS headers, and returning `Retry-After` headers.
  - `/api/image-proxy.ts` now enforces allowlisted `Origin` and `Sec-Fetch-Site: cross-site` `Referer` checks, IP rate limiting, URL length limits (`2048` chars), per-IP concurrency slot keys, and sandboxed image delivery headers (`Content-Security-Policy: default-src 'none'; sandbox`, `Cross-Origin-Resource-Policy: cross-origin`).
  - `/api/media.ts` now redirects to the public CDN when `R2_PUBLIC_BASE_URL` is configured, streams objects cleanly from R2 with conditional `If-None-Match` (`304 Not Modified`), `Content-Length`, abort cleanup, and sandboxed image headers.
  - `/api/extract.ts` now validates URL length, syntax, and `http:`/`https:` scheme before consuming guest IP quota, handles concurrency `ResourceBusyError` (`429` + `Retry-After`), and sanitizes error responses.
- **OAuth Callback Hardening**
  - `/public/auth/callback/index.html` now restricts `window.opener.postMessage` strictly to `window.location.origin` (removing the wildcard `'*'` fallback) and validates leading `?` / `#` prefixes before redirect or broadcast, matching `server.ts`.
- **Internal Error Sanitization**
  - `/lib/accountActions.ts`, `/lib/agencySync.ts`, `/lib/paddleBilling.ts`, `/api/extract.ts`, and `/api/upload.ts` sanitize upstream database/network error messages with `sanitizePublicErrorMessage(...)` so internal table names, endpoints, or stack details are never exposed.
- **Paddle Sandbox-to-Production Isolation & Atomic Transitions**
  - `/lib/paddleBilling.ts` isolates stored `billing.environment` metadata (`sandbox` vs `production`) across active subscription resolution, customer portal session creation, background reconciliation, and account billing summaries so sandbox test subscriptions do not carry over into production.
  - Plan upgrades keep any scheduled cancellation intact if an immediate prorated charge fails (`on_payment_failure: 'prevent_change'`), rather than clearing `scheduled_change` prior to payment confirmation.
  - Configuration error messages when `PADDLE_ENV=production` no longer reference Paddle Sandbox.
- **SEO, Headers & Canonical Alignment**
  - `/public/sitemap.xml` includes all indexable canonical routes (`/banco-publico`, `/politicas-de-contenido`, `/politicas-de-cookies`, `/propiedad-intelectual-y-responsabilidad`, `/cosas-a-tener-en-cuenta-modo-agencia`, and `/responsabilidad-modo-agencia`).
  - `/public/_headers` removes `payment=()` from `Permissions-Policy` to permit Apple Pay / Google Pay wallets inside Paddle Checkout.
  - `/src/lib/schemaExport.ts` defaults its server origin fallback to `https://botvexapi.com`.
- **Final Pre-Domain Deep Security Audit & Hardening**
  - **Bounded Request Buffers Across Serverless Routes**: Updated `/lib/vercelHttp.ts` (`PayloadTooLargeError`, `readRawRequestBuffer`, `readBoundedJsonRequestBody`) to enforce strict byte limits across pre-parsed `Buffer`/`string`/object bodies as well as streams; replaced unbounded `for await` stream loops in `/api/extract.ts` (`128 KB`), `/api/agency/test.ts` (`64 KB`), and `/api/agency/sync.ts` (`1 MB`) to return HTTP `413` with `X-Content-Type-Options: nosniff`.
  - **Quota Count Tamper-Resistance**: Updated `fetchUserActiveDbImageCount` in `/lib/planLimits.ts` to compute `Math.max(SUM(servicios.item_count), COUNT(servicio_productos))` so client manipulation of `servicios.item_count` cannot bypass server-side upload/mapping pre-checks. Hardened `sync_my_quota_images_total` in `/supabase/cuenta_cuota_contadores.sql` to recalculate active + carried free images directly inside Postgres and enforce `GREATEST(authoritative_total, requested_total)`.
  - **RPC Execution Least-Privilege**: Restricted `public.search_link_core_resolve(...)` in `/supabase/subcategorias_esquema.sql` to `service_role` only (`REVOKE ALL` from `PUBLIC, anon, authenticated`) so catalog traffic controls, Quick Security signatures, suspension state, and external server redirection cannot be bypassed via direct PostgREST RPC invocation.
  - **Plan, Payment & Browser Variable Separation Verified**: Confirmed all plan tier resolutions (`resolveUserPlanTier`) rely exclusively on server-writable `user.app_metadata` (`plan`/`tier`) and server environment allowlists; confirmed zero secret keys, service role keys, webhook secrets, or `ADMIN_TEST` variables appear anywhere in `src/` or `VITE_*` frontend configuration; verified SSRF DNS-pinning and redirect-hop protections (`/lib/urlSafety.ts`), magic-byte upload validation bound to user-scoped HMAC upload proofs (`/lib/r2Storage.ts`), and zero high/critical dependency advisories via `bun audit`.

---

## PoC Verification

1. **Unauthenticated Chat Access Blocked (`POST /api/chat`)**
   - Verified via `lib/apiSecurityParity.test.ts` that sending an unauthenticated `POST /api/chat` request without a Bearer token returns HTTP `401` (`{ ok: false }`).
2. **Pre-Validation Before Guest Quota Consumption (`POST /api/extract`)**
   - Verified via `lib/apiSecurityParity.test.ts` that submitting `javascript:alert(1)` returns HTTP `400` and blocked domains return HTTP `403` without setting or incrementing the guest extract cookie.
3. **Origin & Cross-Site Protection (`GET /api/image-proxy`)**
   - Verified via `lib/apiSecurityParity.test.ts` that requests with untrusted `Origin` or `Sec-Fetch-Site: cross-site` + untrusted `Referer` are rejected with HTTP `403`.
4. **Catalog Serverless Route Parity (`OPTIONS /api/v1/catalog`, `POST /api/v1/services/[slug]`)**
   - Verified via `lib/apiSecurityParity.test.ts` that `OPTIONS` advertises `POST` and `X-SearchLink-Signature` headers, and malformed `POST` JSON returns HTTP `400`.
5. **Paddle Production Cutover & Webhook Verification (`lib/paddleBilling.test.ts`)**
   - Verified that switching `PADDLE_ENV=production` isolates prior `sandbox` subscriptions to `free` with no active portal/subscription exposure, updates missing-config notices away from sandbox copy, and enforces timestamped HMAC-SHA256 webhook verification (`verifyPaddleWebhookSignature`).
6. **Oversized Serverless Payload Rejection (`POST /api/extract`, `/api/agency/test`, `/api/agency/sync`)**
   - Verified via `lib/apiSecurityParity.test.ts` that sending JSON payloads exceeding each route's byte cap (`128 KB`, `64 KB`, `1 MB`) returns HTTP `413` with `X-Content-Type-Options: nosniff` instead of buffering unbounded request streams.
