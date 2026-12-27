import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { createClient } from '@supabase/supabase-js';
import { isBlockedPolicyDomain } from './lib/blockedDomains.ts';
import { extractImagesFromUrl, pruneExtractorCaches } from './lib/extractor.ts';
import { PolicyBlockedDomainError } from './lib/urlSafety.ts';
import { ResourceBusyError } from './lib/resourceLimiter.ts';
import { getSecuritySecretConfigStatus } from './lib/serverSecrets.ts';
import { sanitizePublicErrorMessage } from './lib/errorSanitizer.ts';
import {
  getCorsSecurityConfigStatus,
  isOriginAllowed,
  normalizeExactOrigin,
  parseAllowedOrigins,
  resolveVerifiedR2CorsOrigin,
} from './lib/originSecurity.ts';
import {
  cancelMappingJobForUser,
  countActiveMappingJobsForUser,
  countInFlightMappingImagesForUser,
  countUserQueuedOrActiveBatchJobs,
  createAndStartMappingJob,
  flushAndPauseMappingJobsForShutdown,
  getLatestMappingJobForUser,
  getMappingJobForUser,
  getUserConcurrentJobLimit,
  hasActiveAppendJobForService,
  pruneFinishedMappingJobsInMemory,
  resumePendingMappingJobsOnStartup,
  type ExistingServiceProductSnapshot,
  type MappingQueueItemInput,
  type PendingR2UploadPayload,
} from './lib/mappingQueue.ts';
import {
  countUserImageEdits,
  FreeImageEditQuotaError,
  listServiceImageEditJobs,
  markServiceImageEditJobSeen,
  startServiceImageEditJob,
} from './lib/imageEditQueue.ts';
import {
  pruneNotificationCaches,
  pullServerNotifications,
} from './lib/serverNotificationsFeed.ts';
import {
  ADMIN_EXTRACT_MAX_IMAGES,
  checkAccountCatalogImageQuota,
  checkAndBlockExhaustedGuestImageBank,
  checkAndConsumeGuestExtractQuota,
  consumeGuestImageBankAttempt,
  fetchUserActiveDbServicesCount,
  fetchUserFreeUsageLedger,
  FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY,
  getClientIp,
  getPlanDisplayName,
  getPlanLimitsForTier,
  GUEST_EXTRACT_MAX_IMAGES,
  inspectGuestExtractStatus,
  inspectGuestImageBankStatus,
  invalidateUserImageQuotaCache,
  isAdminTestEmail,
  isImageKeyTrackedForUser,
  markFreeAccountImageConsumed,
  prunePlanLimitsMemoryCaches,
  resolveUserPlanTier,
  unmarkFreeAccountImageConsumed,
  verifySupabaseBearerUser,
} from './lib/planLimits.ts';
import {
  buildClearQuotaCookiesHeaders,
  deleteServiceProductImageForUser,
  deleteUserCoreService,
  downloadServiceProductImageForUser,
  getServiceTrafficLimitsForUser,
  getServiceTrafficMetricsForUser,
  getServiceTrafficSuspendForUser,
  getUserQuotaSummary,
  pauseAllUserApis,
  permanentlyDeleteUserAccount,
  purgeAllUserR2Images,
  rotateQuickSecuritySecretForUser,
  saveServiceTrafficLimitsForUser,
  saveServiceTrafficSuspendForUser,
  unfreezeAllUserApis,
  verifyOwnedServiceId,
} from './lib/accountActions.ts';
import {
  getSearchLinkIaDailyLimitForTier,
  releaseDailyChatAttemptPersistent,
  reserveDailyChatAttemptPersistent,
  streamSearchLinkChat,
  type SearchLinkChatTurn,
} from './lib/searchLinkChat.ts';
import {
  consumeChatBurstRateLimit,
  consumeExtractIpBurstLimit,
  consumeExtractUserRateLimit,
  consumeGeneralApiRateLimit,
  consumeImageProxyRateLimit,
  pruneRouteRateLimiters,
} from './lib/routeRateLimiter.ts';
import {
  detectAiResponseLocaleFromRequest,
  detectLocaleFromRequest,
  type SupportedLocale,
} from './lib/localeDetection.ts';
import { fetchProxiedImage } from './lib/imageProxy.ts';
import {
  checkImageBankRateLimit,
  consumeImageBankRateLimit,
  hasImageBankPlusAccess,
  ImageBankConfigError,
  ImageBankUpstreamError,
  searchPublicImageBank,
} from './lib/imageBank.ts';
import {
  deleteImageFromR2,
  deleteImagesFromR2,
  ensureR2BucketCorsForOrigin,
  getR2PublicBaseUrl,
  isValidMediaKey,
  openImageStreamFromR2,
  resolveMediaUrl,
  signUploadProof,
  verifyImageObjectExistsInR2,
  verifyUploadProof,
} from './lib/r2Storage.ts';
import {
  extractCoreRequestParams,
  getSearchLinkCoreManifest,
  getSupabaseServerConfig,
  invalidateCoreCatalogCache,
  pruneSupabaseServerCaches,
  resolveBrowserEndpointAccess,
  resolveSearchLinkCoreEndpoint,
  SEARCH_LINK_CORE_NAME,
  SEARCH_LINK_CORE_VERSION,
} from './lib/supabaseServer.ts';
import {
  createPresignedUploadTargetsForUser,
  decodeBase64ImagePayload,
  getRequestOrigin,
  MAX_UPLOAD_BYTES,
  processAndStoreUploadedImage,
  sanitizeUploadFolderPrefix,
  type PresignUploadItemInput,
} from './lib/uploadHandler.ts';
import {
  executeAgencyServerDisconnect,
  executeAgencyServerSync,
  executeAgencyServerTest,
  type AgencySyncEventType,
  type AgencySyncFallbackService,
} from './lib/agencySync.ts';
import {
  executeSyncPullRequest,
  getOrCreateAccountSyncSecret,
  rotateAccountSyncSecret,
} from './lib/syncSecret.ts';
import {
  addPanelSuspendedService,
  applyPanelModerationAction,
  authorizeCloudApiAccount,
  authorizeCloudApiAudioApi,
  authorizeCloudApiMediaApi,
  authorizeCloudApiTextApi,
  authorizeCloudApiVisionApi,
  getPanelAiTestModels,
  getPanelCorporatePauses,
  getPanelFileBranchItems,
  getPanelGateStatus,
  getPanelSuspendedServices,
  getPanelUserDetail,
  getPanelVaultStatus,
  isPanelAdminEmail,
  listPanelUsers,
  lockPanelGateSession,
  removePanelSuspendedService,
  resolvePanelFileBranchDownload,
  runPanelAiVisionTest,
  savePanelCorporatePauses,
  unlockPanelGate,
  unlockPanelVault,
  verifyPanelGateSession,
  verifyPanelRecoveryAccess,
} from './lib/panelGate.ts';
import {
  authorizeCloudApiAudioQuota,
  authorizeCloudApiMediaQuota,
  authorizeCloudApiTextQuota,
  authorizeCloudApiVisionQuota,
  deleteCloudApiStoredImage,
  deletePersistentCloudApiImage,
  getCloudApiBotInstructionsByUserId,
  getCloudApiVisionInstructionsByUserId,
  getOrCreatePersistentCloudApiKey,
  getPersistentCloudApiAudioUsage,
  getPersistentCloudApiBotInstructions,
  getPersistentCloudApiTextUsage,
  getPersistentCloudApiVisionUsage,
  getPersistentCloudApiUsage,
  listPersistentCloudApiImages,
  recordCloudApiAudioUsage,
  recordCloudApiMediaCompression,
  recordCloudApiTextUsage,
  recordCloudApiVisionUsage,
  rotatePersistentCloudApiKey,
  savePersistentCloudApiBotInstructions,
} from './lib/cloudApiKeyStore.ts';
import {
  checkCompressWorkerHealth,
  issueMediaUploadTicket,
  MAX_DIRECT_IMAGE_BYTES,
  normalizeMediaProcessPayload,
  processMediaViaWorker,
  readCompressWorkerConfig,
} from './lib/mediaCompressWorker.ts';
import {
  checkAudioWorkerHealth,
  issueAudioUploadTicket,
  MAX_DIRECT_AUDIO_BYTES,
  MAX_MULTIPART_AUDIO_REQUEST_BYTES,
  normalizeAudioTranscribePayload,
  parseMultipartAudioFormData,
  readAudioWorkerConfig,
  transcribeAudioViaWorker,
} from './lib/audioTranscribeWorker.ts';
import {
  estimateTextTokens,
  generateCloudTextWithFailover,
  getCloudTextStatus,
  mergeBotInstructionsIntoMessages,
  normalizeCloudTextRequest,
} from './lib/cloudTextWorker.ts';
import {
  ALLOWED_VISION_MIME_TYPES,
  analyzeCloudVisionWithFailover,
  decodeBase64VisionImage,
  doesTempVisionKeyBelongToOwner,
  downloadSafeRemoteVisionImage,
  getCloudVisionStatus,
  issueVisionUploadTicket,
  loadAndCleanupTempVisionImage,
  MAX_DIRECT_VISION_BYTES,
  MAX_MULTIPART_VISION_REQUEST_BYTES,
  MAX_VISION_TICKET_BYTES,
  normalizeVisionMimeType,
  parseMultipartVisionFormData,
} from './lib/cloudVisionWorker.ts';
import {
  detectImageMagicFormat,
  isR2Configured,
  verifyAudioObjectExistsInR2,
} from './lib/r2Storage.ts';
import { getAccountModerationForUser } from './lib/accountModeration.ts';
import {
  buildSinglePauseError,
  getCorporatePauses,
} from './lib/corporatePauses.ts';
import { getSuspendedServices } from './lib/suspendedServices.ts';
import { verifyAndParseResendWebhook } from './lib/resendEmail.ts';
import { triggerWelcomeEmailForNewUser } from './lib/welcomeEmail.ts';
import { sanitizeUserInstructionsList } from './lib/userInstructionsShared.ts';
import {
  buildClearTurnstileCookieHeader,
  buildUserTurnstileCookieHeader,
  ensureImageBankTurnstileAccess,
  extractTurnstileTokenFromHeaders,
  getTurnstilePublicConfig,
  hasValidUserTurnstileCookie,
  normalizeTurnstileToken,
  verifyTurnstileToken,
} from './lib/turnstile.ts';
import { injectRouteSeoMeta, resolveRouteSeoMeta } from './lib/seoMeta.ts';
import {
  buildBillingStatusResponse,
  cancelCreemSubscriptionForUser,
  changeCreemPlanForUser,
  createCreemCheckoutSession,
  createCreemPortalSessionForUser,
  getCreemClientConfig,
  handleCreemWebhookEvent,
  isPaidPlanCardId,
  previewCreemPlanChangeForUser,
  reconcileCreemSubscriptionIfNeeded,
  resumeCreemSubscriptionForUser,
  syncCreemCheckoutForUser,
} from './lib/creemBilling.ts';
import {
  exchangeDirectGoogleOAuthCode,
  isDirectGoogleOAuthConfigured,
  startDirectGoogleOAuthSession,
} from './lib/googleOAuth.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

function resolveServerPort(): number {
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? '';
    if (arg === '--port' && argv[i + 1]) {
      const parsed = Number(argv[i + 1]);
      if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535) {
        return parsed;
      }
    }
    if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535) {
        return parsed;
      }
    }
  }
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const isDev = (process.env.NODE_ENV || '').trim().toLowerCase() !== 'production';
  if (
    isDev &&
    Number.isInteger(nginxPort) &&
    nginxPort > 0 &&
    envPort === nginxPort
  ) {
    return Number(process.env.DEFAULT_APP_PORT) || 3000;
  }
  return Number.isInteger(envPort) && envPort > 0 && envPort <= 65535
    ? envPort
    : 3000;
}

const PORT = resolveServerPort();

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const isProdEnv =
    (process.env.NODE_ENV || '').trim().toLowerCase() === 'production';

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()',
    );
    res.setHeader(
      'Referrer-Policy',
      req.path.startsWith('/api')
        ? 'no-referrer'
        : 'strict-origin-when-cross-origin',
    );
    if (isProdEnv) {
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains',
      );
    }
    return next();
  });

  const COMPRESSIBLE_MIME_RE =
    /^(?:text\/(?:html|plain|css|xml|javascript)|application\/(?:javascript|x-javascript|json|xml|manifest\+json)|image\/svg\+xml)(?:;|$)/i;

  app.use((req, res, next) => {
    if (
      req.method === 'HEAD' ||
      req.path.startsWith('/api/search-link-ia') ||
      req.path === '/api/image-proxy' ||
      req.path.startsWith('/api/r2/')
    ) {
      return next();
    }

    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    const encoding: 'br' | 'gzip' | null = /\bbr\b/i.test(acceptEncoding)
      ? 'br'
      : /\bgzip\b/i.test(acceptEncoding)
        ? 'gzip'
        : null;

    if (!encoding) {
      return next();
    }

    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);
    let compressor: zlib.BrotliCompress | zlib.Gzip | null = null;
    let compressionDecided = false;

    const initCompressorIfEligible = (firstChunkSize: number): boolean => {
      if (compressionDecided) {
        return Boolean(compressor);
      }
      compressionDecided = true;

      if (res.statusCode < 200 || res.statusCode >= 300 || res.statusCode === 204) {
        return false;
      }
      if (res.getHeader('Content-Encoding')) {
        return false;
      }
      const contentType = String(res.getHeader('Content-Type') || '');
      if (!COMPRESSIBLE_MIME_RE.test(contentType)) {
        return false;
      }
      const rawLength = res.getHeader('Content-Length');
      const declaredLength =
        rawLength !== undefined ? Number(rawLength) : firstChunkSize;
      if (Number.isFinite(declaredLength) && declaredLength < 1024 && !res.writableEnded) {
        return false;
      }

      res.removeHeader('Content-Length');
      res.setHeader('Content-Encoding', encoding);
      const existingVary = String(res.getHeader('Vary') || '');
      if (!/\baccept-encoding\b/i.test(existingVary)) {
        res.setHeader(
          'Vary',
          existingVary ? `${existingVary}, Accept-Encoding` : 'Accept-Encoding',
        );
      }

      compressor =
        encoding === 'br'
          ? zlib.createBrotliCompress({
              params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
            })
          : zlib.createGzip({ level: 6 });

      compressor.on('data', (chunk: Buffer) => {
        if (!res.destroyed) {
          origWrite(chunk);
        }
      });
      compressor.on('end', () => {
        if (!res.destroyed) {
          origEnd();
        }
      });
      compressor.on('error', () => {
        if (!res.destroyed) {
          origEnd();
        }
      });

      return true;
    };

    res.write = ((
      chunk: unknown,
      encodingOrCb?: BufferEncoding | (() => void),
      cb?: () => void,
    ): boolean => {
      const len =
        typeof chunk === 'string'
          ? Buffer.byteLength(chunk)
          : Buffer.isBuffer(chunk) || chunk instanceof Uint8Array
            ? chunk.byteLength
            : 0;
      if (initCompressorIfEligible(len) && compressor) {
        if (typeof encodingOrCb === 'function') {
          return compressor.write(chunk as Buffer, encodingOrCb);
        }
        return compressor.write(chunk as Buffer, encodingOrCb as BufferEncoding, cb);
      }
      if (typeof encodingOrCb === 'function') {
        return origWrite(chunk as Buffer, encodingOrCb);
      }
      return origWrite(chunk as Buffer, encodingOrCb as BufferEncoding, cb);
    }) as typeof res.write;

    res.end = ((
      chunk?: unknown,
      encodingOrCb?: BufferEncoding | (() => void),
      cb?: () => void,
    ): typeof res => {
      const len =
        typeof chunk === 'string'
          ? Buffer.byteLength(chunk)
          : Buffer.isBuffer(chunk) || chunk instanceof Uint8Array
            ? chunk.byteLength
            : 0;
      if (initCompressorIfEligible(len) && compressor) {
        if (typeof chunk === 'function') {
          compressor.end(chunk as () => void);
        } else if (typeof encodingOrCb === 'function') {
          compressor.end(chunk as Buffer, encodingOrCb);
        } else if (chunk !== undefined) {
          compressor.end(chunk as Buffer, encodingOrCb as BufferEncoding, cb);
        } else {
          compressor.end();
        }
        return res;
      }
      if (typeof chunk === 'function') {
        return origEnd(chunk as () => void);
      }
      if (typeof encodingOrCb === 'function') {
        return origEnd(chunk as Buffer, encodingOrCb);
      }
      if (chunk !== undefined) {
        return origEnd(chunk as Buffer, encodingOrCb as BufferEncoding, cb);
      }
      return origEnd();
    }) as typeof res.end;

    return next();
  });

  const allowedOrigins = parseAllowedOrigins();
  app.use('/api', (req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (req.path.startsWith('/v1/')) {
      return next();
    }
    const rawOrigin =
      typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (rawOrigin) {
      res.setHeader('Vary', 'Origin');
      const normalizedOrigin = normalizeExactOrigin(rawOrigin);
      if (normalizedOrigin && isOriginAllowed(normalizedOrigin, allowedOrigins)) {
        res.setHeader('Access-Control-Allow-Origin', normalizedOrigin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Authorization, Content-Type, X-Upload-Folder, x-api-key, X-Turnstile-Token, X-Panel-Gate-Token, X-Panel-Vault-Token',
        );
        res.setHeader(
          'Access-Control-Allow-Methods',
          'GET, POST, PUT, DELETE, OPTIONS',
        );
      } else if (req.method === 'OPTIONS') {
        return res.status(403).json({ error: 'Origen no permitido.' });
      }
    }
    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    if (
      req.path !== '/health' &&
      req.path !== '/image-proxy'
    ) {
      const clientIp = getClientIp(req.headers, req.socket?.remoteAddress);
      const generalLimit = consumeGeneralApiRateLimit(clientIp);
      if (!generalLimit.allowed) {
        res.setHeader('Retry-After', String(generalLimit.retryAfterSeconds));
        return res.status(429).json({
          rateLimited: true,
          error: 'Demasiadas peticiones en poco tiempo. Espera un momento.',
        });
      }
    }
    return next();
  });

  // Skip global JSON parser for routes that define their own limits or require raw body (HMAC)
  const defaultJsonParser = express.json({ limit: '128kb' });
  app.use((req, res, next) => {
    if (
      req.path === '/api/upload' ||
      req.path === '/api/upload/presign' ||
      req.path === '/api/upload/cleanup' ||
      req.path === '/api/jobs/map' ||
      req.path === '/api/chat' ||
      req.path === '/api/creem/webhook' ||
      req.path === '/creem/webhook' ||
      req.path === '/api/webhooks/resend' ||
      req.path === '/api/account/panel-gate/ai-test' ||
      req.path === '/api/account/cloud-api/bot-instructions' ||
      req.path.startsWith('/api/v1/')
    ) {
      return next();
    }
    return defaultJsonParser(req, res, next);
  });

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      ok: true,
      status: 'up',
    });
  });

  app.get('/sitemap.xml', (_req, res) => {
    const publicSitemap = path.join(rootDir, 'public', 'sitemap.xml');
    const distSitemap = path.join(rootDir, 'dist', 'sitemap.xml');
    const sitemapPath = fs.existsSync(publicSitemap) ? publicSitemap : distSitemap;
    if (!fs.existsSync(sitemapPath)) {
      return res.status(404).type('text/plain').send('Sitemap not found');
    }
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(sitemapPath);
  });

  app.get('/robots.txt', (_req, res) => {
    const publicRobots = path.join(rootDir, 'public', 'robots.txt');
    const distRobots = path.join(rootDir, 'dist', 'robots.txt');
    const robotsPath = fs.existsSync(publicRobots) ? publicRobots : distRobots;
    if (!fs.existsSync(robotsPath)) {
      return res.status(404).type('text/plain').send('robots.txt not found');
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(robotsPath);
  });

  app.get('/site.webmanifest', (_req, res) => {
    const publicManifest = path.join(rootDir, 'public', 'site.webmanifest');
    const distManifest = path.join(rootDir, 'dist', 'site.webmanifest');
    const manifestPath = fs.existsSync(publicManifest) ? publicManifest : distManifest;
    if (!fs.existsSync(manifestPath)) {
      return res.status(404).type('text/plain').send('site.webmanifest not found');
    }
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(manifestPath);
  });

  app.get('/llms.txt', (_req, res) => {
    const publicLlms = path.join(rootDir, 'public', 'llms.txt');
    const distLlms = path.join(rootDir, 'dist', 'llms.txt');
    const llmsPath = fs.existsSync(publicLlms) ? publicLlms : distLlms;
    if (!fs.existsSync(llmsPath)) {
      return res.status(404).type('text/plain').send('llms.txt not found');
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(llmsPath);
  });

  app.get('/.well-known/ard.json', (_req, res) => {
    const publicArd = path.join(rootDir, 'public', '.well-known', 'ard.json');
    const distArd = path.join(rootDir, 'dist', '.well-known', 'ard.json');
    const ardPath = fs.existsSync(publicArd) ? publicArd : distArd;
    if (!fs.existsSync(ardPath)) {
      return res.status(404).type('application/json').json({ error: 'ard.json not found' });
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(ardPath);
  });

  app.get('/api/turnstile/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const config = getTurnstilePublicConfig();
    return res.json({
      ok: true,
      enabled: config.enabled,
      siteKey: config.siteKey,
    });
  });

  app.post(
    '/api/turnstile/verify',
    express.json({ type: 'application/json', limit: '16kb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const config = getTurnstilePublicConfig();
      if (!config.enabled) {
        return res.json({
          ok: true,
          enabled: false,
          verified: true,
        });
      }

      const token =
        normalizeTurnstileToken(req.body?.token) ||
        extractTurnstileTokenFromHeaders(req.headers);
      if (!token) {
        return res.status(400).json({
          ok: false,
          verified: false,
          botDetected: false,
          error: 'Completa la verificación humana antes de continuar.',
        });
      }

      const mode =
        req.body?.mode === 'image-bank' ? 'image-bank' : 'auth';
      const expectedAction = mode === 'image-bank' ? 'image_bank' : 'auth_google';
      const clientIp = getClientIp(req.headers, req.socket?.remoteAddress);
      const check = await verifyTurnstileToken({
        token,
        remoteIp: clientIp,
        expectedAction,
      });

      if (!check.verified) {
        return res.status(403).json({
          ok: false,
          verified: false,
          botDetected: check.botDetected,
          error: check.botDetected
            ? 'La verificación humana detectó actividad inusual. Intenta nuevamente.'
            : 'No pudimos completar la verificación humana. Intenta de nuevo.',
        });
      }

      const authUser = await verifySupabaseBearerUser(req.headers);
      if (mode === 'image-bank' && authUser) {
        res.append(
          'Set-Cookie',
          buildUserTurnstileCookieHeader(req.headers, authUser.userId),
        );
      }

      return res.json({
        ok: true,
        enabled: true,
        verified: true,
        userPersisted: Boolean(mode === 'image-bank' && authUser),
      });
    },
  );

  app.get('/api/auth/google/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      ok: true,
      enabled: isDirectGoogleOAuthConfigured(),
    });
  });

  app.post('/api/auth/google/start', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawOriginHeader =
      typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (rawOriginHeader && !isOriginAllowed(rawOriginHeader, allowedOrigins)) {
      return res.status(403).json({
        ok: false,
        error: 'Origen no permitido.',
      });
    }
    if (!isDirectGoogleOAuthConfigured()) {
      return res.status(503).json({
        ok: false,
        enabled: false,
        error: 'Direct Google OAuth is not configured.',
      });
    }
    const body = (req.body ?? {}) as { origin?: unknown; clientProof?: unknown };
    const result = startDirectGoogleOAuthSession({
      clientProof: body.clientProof,
      clientOrigin: body.origin,
      headers: req.headers,
    });
    if (!result.ok) {
      return res.status(result.status).json({
        ok: false,
        error: result.error,
      });
    }
    return res.json({
      ok: true,
      enabled: true,
      url: result.authUrl,
      state: result.state,
      redirectUri: result.redirectUri,
    });
  });

  app.post('/api/auth/google/exchange', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawOriginHeader =
      typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (rawOriginHeader && !isOriginAllowed(rawOriginHeader, allowedOrigins)) {
      return res.status(403).json({
        ok: false,
        error: 'Origen no permitido.',
      });
    }
    const body = (req.body ?? {}) as {
      code?: unknown;
      state?: unknown;
      clientProof?: unknown;
    };
    const result = await exchangeDirectGoogleOAuthCode({
      code: body.code,
      state: body.state,
      clientProof: body.clientProof,
    });
    if (!result.ok) {
      return res.status(result.status).json({
        ok: false,
        error: result.error,
      });
    }
    return res.json({
      ok: true,
      idToken: result.idToken,
      nonce: result.nonce,
    });
  });

  app.post('/api/cache/invalidate', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const slug =
      typeof body.slug === 'string' && body.slug.trim()
        ? body.slug.trim()
        : undefined;
    invalidateUserImageQuotaCache(authUser.userId);
    invalidateCoreCatalogCache(slug ? { slug } : undefined);
    return res.json({ ok: true });
  });

  app.get('/api/extract', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const [authUser, pauses, suspendedServices] = await Promise.all([
      verifySupabaseBearerUser(req.headers),
      getCorporatePauses(),
      getSuspendedServices(),
    ]);
    const status = inspectGuestExtractStatus(
      req.headers,
      req.socket?.remoteAddress,
      authUser,
    );
    if (status.clearCookieHeader) {
      res.setHeader('Set-Cookie', status.clearCookieHeader);
    }
    return res.json({
      ipBlocked: status.ipBlocked,
      attemptsUsed: status.attemptsUsed,
      pauses,
      suspendedServices,
    });
  });

  app.post('/api/extract', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const pauses = await getCorporatePauses();
      if (pauses.pauseUrl) {
        const pauseBoth = pauses.pauseStorage && pauses.pauseUrl;
        return res.status(503).json({
          servicePaused: true,
          pauseKind: 'url',
          pauseBoth,
          resumeAt: pauses.urlResumeAt,
          error: buildSinglePauseError(pauseBoth ? 'both' : 'url'),
        });
      }
      const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      if (!rawUrl || rawUrl.length > 2048 || /[\s\u0000-\u001f\u007f]/.test(rawUrl)) {
        return res.status(400).json({
          error: 'Ingresa una URL válida (http o https).',
        });
      }
      let parsedExtractUrl: URL;
      try {
        parsedExtractUrl = new URL(
          /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`,
        );
      } catch {
        return res.status(400).json({
          error: 'Ingresa una URL válida (http o https).',
        });
      }
      if (
        (parsedExtractUrl.protocol !== 'http:' &&
          parsedExtractUrl.protocol !== 'https:') ||
        !parsedExtractUrl.hostname
      ) {
        return res.status(400).json({
          error: 'Ingresa una URL válida (http o https).',
        });
      }

      if (isBlockedPolicyDomain(parsedExtractUrl.href).blocked) {
        return res.status(403).json({
          policyBlocked: true,
          error: 'Este dominio viola nuestras políticas de contenido',
        });
      }

      const authUser = await verifySupabaseBearerUser(req.headers);
      const clientIp = getClientIp(req.headers, req.socket?.remoteAddress);
      const isAdminAccount = Boolean(authUser && isAdminTestEmail(authUser.email));

      if (!isAdminAccount) {
        const ipBurst = consumeExtractIpBurstLimit(clientIp);
        if (!ipBurst.allowed) {
          res.setHeader('Retry-After', String(ipBurst.retryAfterSeconds));
          return res.status(429).json({
            rateLimited: true,
            error:
              'Demasiadas extracciones en poco tiempo. Espera unos segundos antes de reintentar.',
          });
        }
      }

      const guestQuota = checkAndConsumeGuestExtractQuota(
        req.headers,
        req.socket?.remoteAddress,
        authUser,
      );
      res.setHeader('Set-Cookie', guestQuota.setCookieHeader);

      if (!guestQuota.allowed) {
        return res.status(429).json({
          ipBlocked: true,
          error: 'Su IP ha sido bloqueado. Inicia sesión.',
        });
      }

      const requestedMax =
        typeof req.body?.maxResults === 'number' && Number.isFinite(req.body.maxResults)
          ? Math.max(1, Math.trunc(req.body.maxResults))
          : undefined;

      const extractPlanTier = authUser
        ? resolveUserPlanTier(authUser.email, authUser.appMetadata)
        : 'free';

      if (authUser && !isAdminAccount) {
        const userRate = consumeExtractUserRateLimit(
          authUser.userId,
          extractPlanTier,
        );
        if (!userRate.allowed) {
          res.setHeader('Retry-After', String(userRate.retryAfterSeconds));
          return res.status(429).json({
            rateLimited: true,
            error:
              'Has alcanzado el límite temporal de extracciones. Espera un momento antes de continuar.',
          });
        }
      }

      const tierExtractMaxImages = authUser
        ? getPlanLimitsForTier(extractPlanTier).maxExtractImagesPerUrl
        : GUEST_EXTRACT_MAX_IMAGES;

      const maxResults = !authUser
        ? GUEST_EXTRACT_MAX_IMAGES
        : isAdminAccount
          ? Math.min(requestedMax ?? ADMIN_EXTRACT_MAX_IMAGES, ADMIN_EXTRACT_MAX_IMAGES)
          : Math.min(requestedMax ?? tierExtractMaxImages, tierExtractMaxImages);

      const extractOwnerKey = authUser
        ? `user:${authUser.userId}`
        : `ip:${clientIp}`;

      const result = await extractImagesFromUrl(parsedExtractUrl.href, {
        maxResults,
        ownerKey: extractOwnerKey,
      });

      if (result.images.length === 0) {
        return res.status(422).json({
          error:
            'No se encontraron imágenes válidas de al menos 200×200 píxeles en esa página.',
          sourceUrl: result.sourceUrl,
        });
      }

      return res.json({
        ...result,
        extractLimit: maxResults,
        planTier: extractPlanTier,
      });
    } catch (err) {
      if (err instanceof ResourceBusyError) {
        res.setHeader('Retry-After', String(err.retryAfterSeconds));
        return res.status(err.status).json({
          rateLimited: true,
          error: err.message,
        });
      }
      if (err instanceof PolicyBlockedDomainError) {
        return res.status(403).json({
          policyBlocked: true,
          error: err.message,
        });
      }
      return res.status(400).json({
        error: sanitizePublicErrorMessage(
          err,
          'Ocurrió un error al analizar la página.',
        ),
      });
    }
  });

  app.get('/api/image-proxy', async (req, res) => {
    const rawOrigin =
      typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (rawOrigin) {
      const normalizedOrigin = normalizeExactOrigin(rawOrigin);
      if (!normalizedOrigin || !isOriginAllowed(normalizedOrigin, allowedOrigins)) {
        return res.status(403).send('Forbidden');
      }
    }

    const secFetchSite =
      typeof req.headers['sec-fetch-site'] === 'string'
        ? req.headers['sec-fetch-site'].trim().toLowerCase()
        : '';
    const rawReferer =
      typeof req.headers.referer === 'string' ? req.headers.referer.trim() : '';
    if (secFetchSite === 'cross-site' && rawReferer) {
      const refererOrigin = normalizeExactOrigin(rawReferer);
      if (!refererOrigin || !isOriginAllowed(refererOrigin, allowedOrigins)) {
        return res.status(403).send('Forbidden');
      }
    }

    const clientIp = getClientIp(req.headers, req.socket?.remoteAddress);
    const rate = consumeImageProxyRateLimit(clientIp);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return res.status(429).send('Too many image requests');
    }

    const rawImageUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const rawQueryReferer =
      typeof req.query.ref === 'string' ? req.query.ref : undefined;

    if (!rawImageUrl || rawImageUrl.length > 2048) {
      return res.status(400).send('Invalid url parameter');
    }

    try {
      const { contentType, buffer } = await fetchProxiedImage(
        rawImageUrl,
        rawQueryReferer,
        `ip:${clientIp}`,
      );
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      return res.send(buffer);
    } catch (err) {
      if (err instanceof ResourceBusyError) {
        res.setHeader('Retry-After', String(err.retryAfterSeconds));
        return res.status(err.status).send(err.message);
      }
      return res.status(502).send('Image fetch failed');
    }
  });

  app.get('/api/image-bank/search', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!rawQuery) {
      return res.status(400).json({
        error: 'Escribe una descripción para buscar imágenes.',
      });
    }

    const authUser = await verifySupabaseBearerUser(req.headers);
    const guestCheck = checkAndBlockExhaustedGuestImageBank(
      req.headers,
      req.socket?.remoteAddress,
      authUser,
    );
    if (guestCheck.setCookieHeader) {
      res.append('Set-Cookie', guestCheck.setCookieHeader);
    }
    if (!guestCheck.allowed) {
      return res.status(429).json({
        ipBlocked: true,
        error: 'Su IP ha sido bloqueado. Inicia sesión.',
      });
    }

    const planTier = authUser
      ? resolveUserPlanTier(authUser.email, authUser.appMetadata)
      : 'free';
    const isAdminAccount = Boolean(authUser && isAdminTestEmail(authUser.email));

    const rateCheck = checkImageBankRateLimit(
      req.headers,
      planTier,
      isAdminAccount,
      authUser?.userId,
      req.socket?.remoteAddress,
    );
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
      return res.status(429).json({
        rateLimited: true,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
        error: rateCheck.isPlusWindow
          ? `Límite del plan ${getPlanDisplayName(planTier)}: máximo ${rateCheck.maxPerMinute} búsquedas por minuto en el banco público.`
          : 'Prohibido saturar servidores ajenos. Espera un momento.',
      });
    }

    const turnstileAccess = await ensureImageBankTurnstileAccess({
      headers: req.headers,
      remoteAddress: req.socket?.remoteAddress,
      authUser,
    });
    if (turnstileAccess.setCookieHeader) {
      res.append('Set-Cookie', turnstileAccess.setCookieHeader);
    }
    if (!turnstileAccess.allowed) {
      return res.status(turnstileAccess.status).json({
        turnstileRequired: true,
        botDetected: turnstileAccess.botDetected,
        error: turnstileAccess.botDetected
          ? 'La verificación humana detectó actividad inusual. Intenta nuevamente.'
          : 'Completa la verificación humana para buscar imágenes.',
      });
    }

    try {
      const result = await searchPublicImageBank(rawQuery);
      const consumed = consumeImageBankRateLimit(
        req.headers,
        planTier,
        isAdminAccount,
        authUser?.userId,
        req.socket?.remoteAddress,
      );
      for (const cookieHeader of consumed.cookieHeaders) {
        res.append('Set-Cookie', cookieHeader);
      }

      const guestConsumed = consumeGuestImageBankAttempt(
        req.headers,
        req.socket?.remoteAddress,
        authUser,
      );
      if (guestConsumed.setCookieHeader) {
        res.append('Set-Cookie', guestConsumed.setCookieHeader);
      }

      return res.json({
        ok: true,
        cooldownSeconds: consumed.cooldownSeconds,
        ...result,
      });
    } catch (err) {
      if (err instanceof ImageBankConfigError) {
        return res.status(503).json({
          notConfigured: true,
          error: 'El banco público de imágenes no está disponible en este momento.',
        });
      }
      if (err instanceof ImageBankUpstreamError) {
        return res.status(err.status).json({
          error: sanitizePublicErrorMessage(
            err.message,
            'No se pudo consultar el banco público de imágenes.',
          ),
        });
      }
      return res.status(502).json({
        error: sanitizePublicErrorMessage(
          err,
          'No se pudo consultar el banco público de imágenes.',
        ),
      });
    }
  });

  app.get('/api/image-bank/access', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    const guestStatus = inspectGuestImageBankStatus(
      req.headers,
      req.socket?.remoteAddress,
      authUser,
    );
    if (guestStatus.clearCookieHeader) {
      res.append('Set-Cookie', guestStatus.clearCookieHeader);
    }
    const hasPlusAccess = authUser
      ? hasImageBankPlusAccess(authUser.email, authUser.appMetadata)
      : false;
    const turnstileConfig = getTurnstilePublicConfig();
    const turnstileVerifiedForUser = Boolean(
      turnstileConfig.enabled &&
        authUser &&
        hasValidUserTurnstileCookie(req.headers, authUser.userId),
    );
    return res.json({
      ok: true,
      hasPlusAccess,
      guestIpBlocked: guestStatus.ipBlocked,
      turnstileEnabled: turnstileConfig.enabled,
      turnstileSiteKey: turnstileConfig.siteKey,
      turnstileVerifiedForUser,
    });
  });

  app.get('/api/media', async (req, res) => {
    const key = typeof req.query.k === 'string' ? req.query.k : '';
    if (!key || !isValidMediaKey(key)) {
      return res.status(400).send('Invalid media key');
    }

    const publicBaseUrl = getR2PublicBaseUrl();
    if (publicBaseUrl) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.redirect(302, `${publicBaseUrl}/${key}`);
    }

    try {
      const ifNoneMatch =
        typeof req.headers['if-none-match'] === 'string'
          ? req.headers['if-none-match']
          : undefined;
      const media = await openImageStreamFromR2(key, { ifNoneMatch });
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      if (media.etag) {
        res.setHeader('ETag', media.etag);
      }
      if (media.notModified) {
        return res.status(304).end();
      }
      res.setHeader('Content-Type', media.contentType);
      if (typeof media.contentLength === 'number') {
        res.setHeader('Content-Length', String(media.contentLength));
      }
      res.on('close', () => {
        if (!media.stream.destroyed) {
          media.stream.destroy();
        }
      });
      media.stream.on('error', () => {
        if (!res.headersSent) {
          res.status(404).send('Media not found');
        } else {
          res.end();
        }
      });
      return media.stream.pipe(res);
    } catch {
      return res.status(404).send('Media not found');
    }
  });

  app.post(
    '/api/upload/presign',
    express.json({ type: 'application/json', limit: '256kb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      try {
        const authUser = await verifySupabaseBearerUser(req.headers);
        if (!authUser) {
          return res.status(401).json({
            error: 'Inicia sesión con Google para subir imágenes.',
          });
        }

        const body = (req.body ?? {}) as Record<string, unknown>;
        const purpose =
          body.purpose === 'edit'
            ? 'edit'
            : body.purpose === 'org-logos'
              ? 'org-logos'
              : 'catalog';
        const folder = purpose === 'org-logos' ? 'org-logos' : 'catalog';
        if (folder === 'catalog') {
          const pauses = await getCorporatePauses();
          if (pauses.pauseStorage) {
            const pauseBoth = pauses.pauseStorage && pauses.pauseUrl;
            return res.status(503).json({
              servicePaused: true,
              pauseKind: 'storage',
              pauseBoth,
              resumeAt: pauses.storageResumeAt,
              error: buildSinglePauseError(pauseBoth ? 'both' : 'storage'),
            });
          }
        }
        const rawItems = Array.isArray(body.items) ? body.items : [];
        if (rawItems.length === 0) {
          return res.status(400).json({
            error: 'No se recibieron imágenes para preparar la subida.',
          });
        }
        if ((purpose === 'edit' || purpose === 'org-logos') && rawItems.length > 1) {
          return res.status(400).json({
            error: 'Solo se permite una imagen por operación.',
          });
        }

        const items: PresignUploadItemInput[] = [];
        for (const entry of rawItems) {
          if (!entry || typeof entry !== 'object') continue;
          const row = entry as Record<string, unknown>;
          const clientItemId =
            typeof row.clientItemId === 'string' ? row.clientItemId.trim() : '';
          const mimeType =
            typeof row.mimeType === 'string' ? row.mimeType.trim() : '';
          const sizeBytes =
            typeof row.sizeBytes === 'number' && Number.isFinite(row.sizeBytes)
              ? Math.trunc(row.sizeBytes)
              : 0;
          if (!clientItemId || !mimeType || sizeBytes <= 0) {
            return res.status(400).json({
              error: 'Datos inválidos al preparar la subida directa a R2.',
            });
          }
          items.push({ clientItemId, mimeType, sizeBytes });
        }

        if (items.length === 0) {
          return res.status(400).json({
            error: 'No hay archivos válidos para preparar la subida.',
          });
        }

        const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
        const isAdminAccount = isAdminTestEmail(authUser.email);

        if (purpose === 'catalog') {
          if (!isAdminAccount) {
            const tierLimits = getPlanLimitsForTier(planTier);
            if (items.length > tierLimits.maxImages) {
              return res.status(429).json({
                quotaExceeded: true,
                error: `El lote excede el máximo permitido (${tierLimits.maxImages} imágenes).`,
              });
            }
            const quota = await checkAccountCatalogImageQuota(authUser, planTier);
            const inFlightCount = countInFlightMappingImagesForUser(authUser.userId);
            if (!quota.allowed || items.length + inFlightCount > quota.remaining) {
              return res.status(429).json({
                quotaExceeded: true,
                used: Math.min(quota.limit, quota.used + inFlightCount),
                limit: quota.limit,
                error:
                  planTier === 'free'
                    ? `Has alcanzado el límite de ${quota.limit} imágenes del plan gratuito.`
                    : `Has alcanzado el límite de ${quota.limit} imágenes activas del plan ${getPlanDisplayName(planTier)}.`,
              });
            }
          } else if (items.length > ADMIN_EXTRACT_MAX_IMAGES) {
            return res.status(429).json({
              quotaExceeded: true,
              error: `El lote excede el máximo permitido (${ADMIN_EXTRACT_MAX_IMAGES} imágenes).`,
            });
          }
        } else if (purpose === 'edit') {
          if (planTier === 'free') {
            const { monthlyUsed } = await countUserImageEdits(authUser);
            if (monthlyUsed >= FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY) {
              return res.status(429).json({
                quotaExceeded: true,
                editLimitReached: true,
                period: 'month',
                used: monthlyUsed,
                limit: FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY,
                error: `Has alcanzado el límite de ${FREE_PLAN_MAX_IMAGE_EDITS_MONTHLY} ediciones de imagen este mes en el plan gratuito.`,
              });
            }
          } else {
            const limits = getPlanLimitsForTier(planTier);
            const { monthlyUsed, dailyUsed } = await countUserImageEdits(authUser);
            const planLabel = getPlanDisplayName(planTier);
            if (dailyUsed >= limits.maxImageEditsDaily) {
              return res.status(429).json({
                quotaExceeded: true,
                editLimitReached: true,
                period: 'day',
                used: dailyUsed,
                limit: limits.maxImageEditsDaily,
                error: `Has alcanzado el límite de ${limits.maxImageEditsDaily} ediciones de imagen por día en tu plan ${planLabel}.`,
              });
            }
            if (monthlyUsed >= limits.maxImageEditsMonthly) {
              return res.status(429).json({
                quotaExceeded: true,
                editLimitReached: true,
                period: 'month',
                used: monthlyUsed,
                limit: limits.maxImageEditsMonthly,
                error: `Has alcanzado el límite de ${limits.maxImageEditsMonthly} ediciones de imagen este mes en tu plan ${planLabel}.`,
              });
            }
          }
        }

        const r2CorsOrigin = resolveVerifiedR2CorsOrigin(
          req.headers,
          allowedOrigins,
        );
        if (r2CorsOrigin) {
          await ensureR2BucketCorsForOrigin(r2CorsOrigin);
        }
        const requestOrigin = getRequestOrigin(req.headers);

        const uploads = await createPresignedUploadTargetsForUser({
          userId: authUser.userId,
          folder,
          requestOrigin,
          items,
        });

        return res.json({ ok: true, uploads });
      } catch (err) {
        return res.status(400).json({
          error: sanitizePublicErrorMessage(
            err,
            'No se pudieron generar los permisos de subida directa.',
          ),
        });
      }
    },
  );

  app.post(
    '/api/upload/cleanup',
    express.json({ type: 'application/json', limit: '128kb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      try {
        const authUser = await verifySupabaseBearerUser(req.headers);
        if (!authUser) {
          return res.status(401).json({
            error: 'Inicia sesión con Google para limpiar archivos temporales.',
          });
        }

        const body = (req.body ?? {}) as Record<string, unknown>;
        const rawItems = Array.isArray(body.items) ? body.items : [];
        const verifiedKeys: string[] = [];

        for (const entry of rawItems) {
          if (!entry || typeof entry !== 'object') continue;
          const row = entry as Record<string, unknown>;
          const r2Key = typeof row.r2Key === 'string' ? row.r2Key.trim() : '';
          const uploadProof = row.uploadProof;
          if (
            r2Key &&
            isValidMediaKey(r2Key) &&
            verifyUploadProof(authUser.userId, r2Key, uploadProof)
          ) {
            verifiedKeys.push(r2Key);
          }
        }

        if (verifiedKeys.length === 0) {
          return res.json({ ok: true, deletedCount: 0 });
        }

        const deletedCount = await deleteImagesFromR2(verifiedKeys);
        for (const key of verifiedKeys) {
          unmarkFreeAccountImageConsumed(authUser.userId, key);
        }

        return res.json({ ok: true, deletedCount });
      } catch (err) {
        return res.status(400).json({
          error: sanitizePublicErrorMessage(
            err,
            'No se pudieron limpiar las imágenes temporales.',
          ),
        });
      }
    },
  );

  app.post(
    '/api/upload',
    express.json({ type: 'application/json', limit: '6mb' }),
    express.raw({ type: 'image/*', limit: MAX_UPLOAD_BYTES }),
    async (req, res) => {
      try {
        const authUser = await verifySupabaseBearerUser(req.headers);
        if (!authUser) {
          return res.status(401).json({
            error: 'Inicia sesión con Google para subir imágenes.',
          });
        }

        const buffer = Buffer.isBuffer(req.body)
          ? req.body
          : decodeBase64ImagePayload(req.body);

        if (!buffer || buffer.byteLength === 0) {
          return res.status(400).json({
            error: 'No se recibió un archivo de imagen válido.',
          });
        }

        const rawFolder =
          typeof req.headers['x-upload-folder'] === 'string'
            ? req.headers['x-upload-folder']
            : typeof req.query.folder === 'string'
              ? req.query.folder
              : req.body &&
                  typeof req.body === 'object' &&
                  !Buffer.isBuffer(req.body)
                ? (req.body as Record<string, unknown>).folder
                : undefined;

        const folder = sanitizeUploadFolderPrefix(rawFolder);
        if (folder === 'catalog') {
          const pauses = await getCorporatePauses();
          if (pauses.pauseStorage) {
            const pauseBoth = pauses.pauseStorage && pauses.pauseUrl;
            return res.status(503).json({
              servicePaused: true,
              pauseKind: 'storage',
              pauseBoth,
              resumeAt: pauses.storageResumeAt,
              error: buildSinglePauseError(pauseBoth ? 'both' : 'storage'),
            });
          }
        }
        const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
        const isAdminAccount = isAdminTestEmail(authUser.email);
        if (folder === 'catalog' && !isAdminAccount) {
          const quota = await checkAccountCatalogImageQuota(authUser, planTier);
          const inFlightCount = countInFlightMappingImagesForUser(authUser.userId);
          if (!quota.allowed || inFlightCount >= quota.remaining) {
            return res.status(429).json({
              quotaExceeded: true,
              used: Math.min(quota.limit, quota.used + inFlightCount),
              limit: quota.limit,
              error:
                planTier === 'free'
                  ? `Has alcanzado el límite de ${quota.limit} imágenes del plan gratuito.`
                  : `Has alcanzado el límite de ${quota.limit} imágenes activas del plan ${getPlanDisplayName(planTier)}.`,
            });
          }
        }

        const result = await processAndStoreUploadedImage(
          buffer,
          getRequestOrigin(req.headers),
          folder,
        );

        if (folder === 'catalog' && !isAdminAccount) {
          markFreeAccountImageConsumed(authUser, result.key);
        }

        return res.json({
          ...result,
          uploadProof: signUploadProof(authUser.userId, result.key, 3600),
        });
      } catch (err) {
        return res.status(400).json({
          error: sanitizePublicErrorMessage(
            err,
            'Ocurrió un error al subir la imagen.',
          ),
        });
      }
    },
  );

  app.post(
    '/api/jobs/map',
    express.json({ type: 'application/json', limit: '30mb' }),
    async (req, res) => {
      try {
        const authUser = await verifySupabaseBearerUser(req.headers);
        if (!authUser) {
          return res.status(401).json({
            error: 'Inicia sesión con Google para iniciar el proceso en segundo plano.',
          });
        }

        const isAdminAccountEarly = isAdminTestEmail(authUser.email);
        const maxUserConcurrentJobs = getUserConcurrentJobLimit(isAdminAccountEarly);
        if (countUserQueuedOrActiveBatchJobs(authUser.userId) >= maxUserConcurrentJobs) {
          return res.status(429).json({
            queueBusy: true,
            error:
              'Ya tienes procesos activos en la cola global. Espera a que termine uno antes de enviar otro lote.',
          });
        }

        const body = (req.body ?? {}) as Record<string, unknown>;
        const sourceType = body.sourceType === 'url' ? 'url' : 'files';
        const sourceUrl =
          typeof body.sourceUrl === 'string' && body.sourceUrl.trim()
            ? body.sourceUrl.trim()
            : null;
        const targetServiceId =
          typeof body.targetServiceId === 'string' && body.targetServiceId.trim()
            ? body.targetServiceId.trim()
            : null;
        let serviceSlug =
          typeof body.serviceSlug === 'string' ? body.serviceSlug.trim() : '';
        let keyPrefix =
          typeof body.keyPrefix === 'string' ? body.keyPrefix.trim() : '';
        let keyHash =
          typeof body.keyHash === 'string' ? body.keyHash.trim() : '';
        const rawItems = Array.isArray(body.items) ? body.items : [];

        if (
          rawItems.length === 0 ||
          (!targetServiceId && (!serviceSlug || !keyPrefix || !keyHash))
        ) {
          return res.status(400).json({
            error: 'Faltan datos válidos del lote para iniciar en segundo plano.',
          });
        }

        if (sourceUrl && isBlockedPolicyDomain(sourceUrl).blocked) {
          return res.status(403).json({
            policyBlocked: true,
            error: 'Este dominio viola nuestras políticas de contenido',
          });
        }

        const requestOrigin = getRequestOrigin(req.headers);
        const items: MappingQueueItemInput[] = [];
        const pendingUploads = new Map<string, PendingR2UploadPayload>();
        const preUploadedKeysToVerify: string[] = [];

        for (const entry of rawItems) {
          if (!entry || typeof entry !== 'object') continue;
          const item = entry as Record<string, unknown>;
          const clientItemId =
            typeof item.clientItemId === 'string' ? item.clientItemId.trim() : '';
          if (!clientItemId) continue;

          const r2Key = typeof item.r2Key === 'string' ? item.r2Key.trim() : '';
          const uploadProof = item.uploadProof;
          const dataBase64 =
            typeof item.dataBase64 === 'string' ? item.dataBase64.trim() : '';
          const sourceImageUrl =
            typeof item.sourceImageUrl === 'string'
              ? item.sourceImageUrl.trim()
              : '';
          const originalUrl =
            typeof item.originalUrl === 'string' ? item.originalUrl.trim() : undefined;

          if (
            (sourceImageUrl && isBlockedPolicyDomain(sourceImageUrl).blocked) ||
            (originalUrl && isBlockedPolicyDomain(originalUrl).blocked)
          ) {
            return res.status(403).json({
              policyBlocked: true,
              error: 'Este dominio viola nuestras políticas de contenido',
            });
          }

          const savedPercent =
            typeof item.savedPercent === 'number' && Number.isFinite(item.savedPercent)
              ? Math.max(0, Math.min(99, Math.trunc(item.savedPercent)))
              : 0;
          const compressedBytes =
            typeof item.compressedBytes === 'number' &&
            Number.isFinite(item.compressedBytes)
              ? Math.max(0, Math.trunc(item.compressedBytes))
              : 0;

          if (r2Key) {
            if (
              !isValidMediaKey(r2Key) ||
              !verifyUploadProof(authUser.userId, r2Key, uploadProof)
            ) {
              return res.status(400).json({
                error:
                  'Referencia de imagen inválida o expirada. Vuelve a subir las imágenes.',
              });
            }
            const canonicalImageUrl = resolveMediaUrl(r2Key, requestOrigin);
            preUploadedKeysToVerify.push(r2Key);
            items.push({
              clientItemId,
              r2Key,
              imageUrl: canonicalImageUrl,
              originalUrl,
              savedPercent,
              compressedBytes,
            });
            continue;
          }

          if (dataBase64) {
            const buffer = decodeBase64ImagePayload({ dataBase64 });
            pendingUploads.set(clientItemId, { buffer });
            items.push({
              clientItemId,
              originalUrl,
              savedPercent,
              compressedBytes: compressedBytes || buffer.byteLength,
            });
            continue;
          }

          if (sourceImageUrl && /^https?:\/\//i.test(sourceImageUrl)) {
            pendingUploads.set(clientItemId, { sourceImageUrl });
            items.push({
              clientItemId,
              sourceImageUrl,
              originalUrl,
              savedPercent,
              compressedBytes,
            });
          }
        }

        if (items.length === 0) {
          return res.status(400).json({
            error: 'No hay imágenes válidas para procesar en segundo plano.',
          });
        }

        if (preUploadedKeysToVerify.length > 0) {
          let verifyCursor = 0;
          let invalidR2Message: string | null = null;
          const checkConcurrency = Math.min(8, preUploadedKeysToVerify.length);
          await Promise.all(
            Array.from({ length: checkConcurrency }, async () => {
              while (verifyCursor < preUploadedKeysToVerify.length && !invalidR2Message) {
                const key = preUploadedKeysToVerify[verifyCursor++];
                if (!key) continue;
                const head = await verifyImageObjectExistsInR2(key, {
                  verifyMagicBytes: true,
                  deleteOnInvalidBytes: true,
                });
                if (!head.exists || head.sizeBytes <= 0) {
                  invalidR2Message =
                    'Una o más imágenes no terminaron de guardarse en R2.';
                  return;
                }
                if (head.sizeBytes > MAX_UPLOAD_BYTES) {
                  invalidR2Message =
                    'Una imagen subida excede el límite máximo permitido de 4 MB.';
                  return;
                }
                if (!head.validImageBytes) {
                  invalidR2Message =
                    'Una o más imágenes subidas no corresponden a un formato de imagen válido.';
                  return;
                }
              }
            }),
          );
          if (invalidR2Message) {
            return res.status(400).json({ error: invalidR2Message });
          }
        }

        let targetServiceName: string | null = null;
        let existingBasePosition = 0;
        let existingItemCount = 0;
        let existingProducts: ExistingServiceProductSnapshot[] = [];
        let additionalKeyHashes: string[] = [];

        if (targetServiceId) {
          if (hasActiveAppendJobForService(authUser.userId, targetServiceId)) {
            return res.status(409).json({
              error:
                'Ese servicio ya tiene una actualización en curso. Espera a que termine.',
            });
          }

          const { url: supabaseUrl, key: supabaseAnonKey } =
            getSupabaseServerConfig();
          if (!supabaseUrl || !supabaseAnonKey) {
            return res.status(503).json({
              error: 'Configuración de base de datos no disponible temporalmente.',
            });
          }

          const userClient = createClient(supabaseUrl, supabaseAnonKey, {
            auth: { persistSession: false, autoRefreshToken: false },
            global: {
              headers: {
                Authorization: `Bearer ${authUser.accessToken}`,
              },
            },
          });

          const { data: existingService, error: existingServiceErr } =
            await userClient
              .from('servicios')
              .select(
                'id, public_slug, nombre, item_count, servicio_productos(id, position, nombre, categoria, subcategoria, descripcion, image_url, r2_key, saved_percent), servicio_api_keys(key_prefix, key_hash, is_active)',
              )
              .eq('id', targetServiceId)
              .eq('user_id', authUser.userId)
              .maybeSingle();

          if (existingServiceErr || !existingService?.id) {
            return res.status(404).json({
              error: 'El servicio seleccionado no existe o no pertenece a tu cuenta.',
            });
          }

          serviceSlug = String(existingService.public_slug || serviceSlug || '');
          targetServiceName =
            typeof existingService.nombre === 'string' && existingService.nombre.trim()
              ? existingService.nombre.trim()
              : 'Servicio BotVex API';

          const rawProds = Array.isArray(existingService.servicio_productos)
            ? (existingService.servicio_productos as Array<Record<string, unknown>>)
            : [];
          existingProducts = rawProds.map((p, idx) => {
            const cat = String(p.categoria || 'General');
            const subcat =
              typeof p.subcategoria === 'string' && p.subcategoria.trim()
                ? p.subcategoria.trim()
                : cat;
            return {
              id: String(p.id || `existing-${idx}`),
              position:
                typeof p.position === 'number' && Number.isFinite(p.position)
                  ? Math.trunc(p.position)
                  : idx,
              nombre: String(p.nombre || ''),
              categoria: cat,
              subcategoria: subcat,
              descripcion: String(p.descripcion || ''),
              imageUrl: String(p.image_url || ''),
              r2Key: typeof p.r2_key === 'string' && p.r2_key ? p.r2_key : null,
              savedPercent:
                typeof p.saved_percent === 'number' && Number.isFinite(p.saved_percent)
                  ? Math.trunc(p.saved_percent)
                  : 0,
            };
          });

          const maxExistingPos = existingProducts.reduce(
            (maxPos, p) => Math.max(maxPos, p.position),
            -1,
          );
          existingBasePosition = maxExistingPos + 1;
          existingItemCount = Math.max(
            typeof existingService.item_count === 'number' &&
              Number.isFinite(existingService.item_count)
              ? Math.max(0, Math.trunc(existingService.item_count))
              : 0,
            existingProducts.length,
          );

          const rawKeys = Array.isArray(existingService.servicio_api_keys)
            ? (existingService.servicio_api_keys as Array<Record<string, unknown>>)
            : [];
          const activeKeys = rawKeys.filter((k) => k.is_active !== false);
          const primaryKey = activeKeys[0] || rawKeys[0];
          if (primaryKey) {
            keyPrefix =
              typeof primaryKey.key_prefix === 'string' && primaryKey.key_prefix
                ? primaryKey.key_prefix
                : keyPrefix;
            keyHash =
              typeof primaryKey.key_hash === 'string' && primaryKey.key_hash
                ? primaryKey.key_hash
                : keyHash;
          }
          additionalKeyHashes = rawKeys
            .map((k) => (typeof k.key_hash === 'string' ? k.key_hash : ''))
            .filter(Boolean);
        }

        const isAdminAccount = isAdminTestEmail(authUser.email);
        const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);

        if (!isAdminAccount) {
          const tierLimits = getPlanLimitsForTier(planTier);
          if (!targetServiceId) {
            const dbServicesCount = await fetchUserActiveDbServicesCount(authUser);
            const inFlightServicesCount = countActiveMappingJobsForUser(authUser.userId);
            const totalActiveServices = dbServicesCount + inFlightServicesCount;
            if (totalActiveServices >= tierLimits.maxServices) {
              return res.status(429).json({
                quotaExceeded: true,
                serviceLimitExceeded: true,
                used: totalActiveServices,
                limit: tierLimits.maxServices,
                error:
                  planTier === 'free'
                    ? `Has alcanzado el límite de ${tierLimits.maxServices} servicios activos del plan gratuito.`
                    : `Has alcanzado el límite de ${tierLimits.maxServices} servicios activos del plan ${getPlanDisplayName(planTier)}.`,
              });
            }
          }

          if (items.length > tierLimits.maxImages) {
            return res.status(429).json({
              quotaExceeded: true,
              error: `El lote excede el máximo permitido (${tierLimits.maxImages} imágenes).`,
            });
          }

          const quota = await checkAccountCatalogImageQuota(authUser, planTier);
          const inFlightImages = countInFlightMappingImagesForUser(authUser.userId);
          const untrackedIncomingCount = items.filter(
            (item) => !(item.r2Key && isImageKeyTrackedForUser(authUser.userId, item.r2Key)),
          ).length;

          const overLimit =
            untrackedIncomingCount === 0
              ? quota.used + inFlightImages > quota.limit
              : !quota.allowed || untrackedIncomingCount + inFlightImages > quota.remaining;

          if (overLimit) {
            return res.status(429).json({
              quotaExceeded: true,
              used: Math.min(quota.limit, quota.used + inFlightImages),
              limit: quota.limit,
              error:
                planTier === 'free'
                  ? `Has alcanzado el límite de ${quota.limit} imágenes del plan gratuito.`
                  : `Has alcanzado el límite de ${quota.limit} imágenes activas del plan ${getPlanDisplayName(planTier)}.`,
            });
          }
        } else {
          if (items.length > ADMIN_EXTRACT_MAX_IMAGES) {
            return res.status(429).json({
              quotaExceeded: true,
              error: `El lote excede el máximo permitido (${ADMIN_EXTRACT_MAX_IMAGES} imágenes).`,
            });
          }
        }

        if (!isAdminAccount) {
          for (const key of preUploadedKeysToVerify) {
            markFreeAccountImageConsumed(authUser, key);
          }
        }

        const job = await createAndStartMappingJob({
          authUser,
          requestOrigin,
          sourceType,
          sourceUrl,
          targetServiceId,
          targetServiceName,
          existingBasePosition,
          existingItemCount,
          existingProducts,
          additionalKeyHashes,
          serviceSlug,
          keyPrefix,
          keyHash,
          items,
          pendingUploads,
          userInstructions: sanitizeUserInstructionsList(body.userInstructions),
        });

        return res.status(202).json({ ok: true, job });
      } catch (err) {
        return res.status(400).json({
          error: sanitizePublicErrorMessage(
            err,
            'No se pudo iniciar la cola en segundo plano.',
          ),
        });
      }
    },
  );

  app.get('/api/jobs/map/active', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({
        error: 'Inicia sesión para consultar tu cola activa.',
      });
    }

    const job = await getLatestMappingJobForUser(authUser);
    return res.json({ ok: true, job });
  });

  app.get('/api/jobs/map/:jobId', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({
        error: 'Inicia sesión para consultar el progreso del mapeo.',
      });
    }

    const jobId = typeof req.params.jobId === 'string' ? req.params.jobId.trim() : '';
    if (!jobId) {
      return res.status(400).json({ error: 'Falta el ID del trabajo.' });
    }

    const job = await getMappingJobForUser(
      jobId,
      authUser.userId,
      authUser.accessToken,
    );
    if (!job) {
      return res.status(404).json({ error: 'Trabajo de mapeo no encontrado.' });
    }

    return res.json({ ok: true, job });
  });

  app.post('/api/jobs/map/:jobId/cancel', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({
        error: 'Inicia sesión para cancelar el trabajo.',
      });
    }

    const jobId = typeof req.params.jobId === 'string' ? req.params.jobId.trim() : '';
    if (!jobId) {
      return res.status(400).json({ error: 'Falta el ID del trabajo.' });
    }

    const job = await cancelMappingJobForUser(
      jobId,
      authUser.userId,
      authUser.accessToken,
    );
    if (!job) {
      return res.status(404).json({ error: 'Trabajo de mapeo no encontrado.' });
    }

    return res.json({ ok: true, job });
  });

  app.post(
    '/api/services/:serviceId/edit-image',
    express.json({ type: 'application/json', limit: '8mb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      try {
        const authUser = await verifySupabaseBearerUser(req.headers);
        if (!authUser) {
          return res.status(401).json({
            error: 'Inicia sesión con Google para editar imágenes.',
          });
        }

        const serviceId =
          typeof req.params.serviceId === 'string' ? req.params.serviceId.trim() : '';
        const body = (req.body ?? {}) as Record<string, unknown>;
        const productId =
          typeof body.productId === 'string' ? body.productId.trim() : '';
        const productPosition =
          typeof body.productPosition === 'number' &&
          Number.isFinite(body.productPosition)
            ? Math.trunc(body.productPosition)
            : null;
        const sourceType = body.sourceType === 'url' ? 'url' : 'storage';
        const oldImageUrl =
          typeof body.oldImageUrl === 'string' ? body.oldImageUrl.trim() : '';
        const sourceUrl =
          typeof body.sourceUrl === 'string' ? body.sourceUrl.trim() : '';
        const savedPercent =
          typeof body.savedPercent === 'number' && Number.isFinite(body.savedPercent)
            ? Math.max(0, Math.min(99, Math.trunc(body.savedPercent)))
            : 0;

        if (!serviceId || !productId) {
          return res.status(400).json({
            error: 'Faltan los identificadores del servicio o producto a editar.',
          });
        }

        const ownedService = await verifyOwnedServiceId(authUser, serviceId);
        if (!ownedService) {
          return res.status(404).json({
            error: 'Servicio no encontrado.',
          });
        }

        if (sourceUrl && isBlockedPolicyDomain(sourceUrl).blocked) {
          return res.status(403).json({
            policyBlocked: true,
            error: 'Esta URL infringe nuestras políticas de contenido.',
          });
        }

        const preUploadedKey =
          typeof body.r2Key === 'string' ? body.r2Key.trim() : '';
        const compressedBytesInput =
          typeof body.compressedBytes === 'number' &&
          Number.isFinite(body.compressedBytes)
            ? Math.max(0, Math.trunc(body.compressedBytes))
            : 0;

        let buffer: Buffer | undefined;
        let verifiedPreUploadedKey: string | undefined;
        let verifiedPreUploadedSizeBytes: number | undefined;

        if (preUploadedKey) {
          if (
            !isValidMediaKey(preUploadedKey) ||
            !verifyUploadProof(authUser.userId, preUploadedKey, body.uploadProof)
          ) {
            return res.status(400).json({
              error: 'Referencia de imagen inválida o expirada. Intenta subirla de nuevo.',
            });
          }
          const head = await verifyImageObjectExistsInR2(preUploadedKey, {
            verifyMagicBytes: true,
            deleteOnInvalidBytes: true,
          });
          if (!head.exists || head.sizeBytes <= 0) {
            return res.status(400).json({
              error: 'La imagen subida no se encontró en R2.',
            });
          }
          if (head.sizeBytes > MAX_UPLOAD_BYTES) {
            return res.status(400).json({
              error: 'La imagen comprimida excede el tamaño máximo permitido (4 MB).',
            });
          }
          if (!head.validImageBytes) {
            return res.status(400).json({
              error: 'El archivo subido no corresponde a un formato de imagen válido.',
            });
          }
          verifiedPreUploadedKey = preUploadedKey;
          verifiedPreUploadedSizeBytes = compressedBytesInput || head.sizeBytes;
        } else {
          buffer = decodeBase64ImagePayload(body);
          if (!buffer || buffer.byteLength === 0) {
            return res.status(400).json({
              error: 'No se recibió una imagen comprimida válida.',
            });
          }
          if (buffer.byteLength > MAX_UPLOAD_BYTES) {
            return res.status(400).json({
              error: 'La imagen comprimida excede el tamaño máximo permitido (4 MB).',
            });
          }
        }

        const job = await startServiceImageEditJob({
          authUser,
          requestOrigin: getRequestOrigin(req.headers),
          serviceId,
          productId,
          productPosition,
          sourceType,
          oldImageUrl,
          buffer,
          preUploadedR2Key: verifiedPreUploadedKey,
          preUploadedSizeBytes: verifiedPreUploadedSizeBytes,
          savedPercent,
          userInstructions: sanitizeUserInstructionsList(body.userInstructions),
        });

        return res.status(202).json({ ok: true, job });
      } catch (err) {
        if (err instanceof FreeImageEditQuotaError) {
          return res.status(429).json({
            quotaExceeded: true,
            editLimitReached: true,
            period: err.period,
            used: err.used,
            limit: err.limit,
            error: err.message,
          });
        }
        return res.status(400).json({
          error: sanitizePublicErrorMessage(
            err,
            'No se pudo iniciar la edición de la imagen.',
          ),
        });
      }
    },
  );

  app.get('/api/services/:serviceId/edit-jobs', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({
        error: 'Inicia sesión para consultar las ediciones en curso.',
      });
    }

    const serviceId =
      typeof req.params.serviceId === 'string' ? req.params.serviceId.trim() : '';
    if (!serviceId) {
      return res.status(400).json({ error: 'Falta el ID del servicio.' });
    }

    const jobs = await listServiceImageEditJobs(authUser, serviceId);
    return res.json({ ok: true, jobs });
  });

  app.post('/api/services/:serviceId/edit-jobs/:jobId/seen', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({
        error: 'Inicia sesión para confirmar el estado.',
      });
    }

    const serviceId =
      typeof req.params.serviceId === 'string' ? req.params.serviceId.trim() : '';
    const jobId = typeof req.params.jobId === 'string' ? req.params.jobId.trim() : '';
    if (!serviceId || !jobId) {
      return res.status(400).json({ error: 'Faltan los identificadores del trabajo.' });
    }

    await markServiceImageEditJobSeen(authUser, serviceId, jobId);
    return res.json({ ok: true });
  });

  app.post(
    '/api/chat',
    express.json({ type: 'application/json', limit: '128kb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const authUser = await verifySupabaseBearerUser(req.headers);
      if (!authUser) {
        return res.status(401).json({
          ok: false,
          error: 'Inicia sesión con Google para usar BotVex Asistente.',
        });
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const message = typeof body.message === 'string' ? body.message : '';
      const serviceSlug =
        typeof body.serviceSlug === 'string' ? body.serviceSlug : undefined;
      const apiKey = typeof body.apiKey === 'string' ? body.apiKey : undefined;
      const serviceName =
        typeof body.serviceName === 'string' ? body.serviceName : undefined;
      const organizationName =
        typeof body.organizationName === 'string'
          ? body.organizationName
          : undefined;
      const userId = authUser.userId;
      const bodyLocale: SupportedLocale =
        body.locale === 'en' || body.locale === 'pt' || body.locale === 'es'
          ? body.locale
          : 'en';
      const detectedAi = await detectAiResponseLocaleFromRequest(
        req.headers,
        req.socket?.remoteAddress,
      );
      const locale: SupportedLocale =
        detectedAi.source !== 'default' ? detectedAi.locale : bodyLocale;
      const preferredReplyLanguage =
        detectedAi.source !== 'default' ? detectedAi.replyLanguageName : null;
      const history = Array.isArray(body.history)
        ? (body.history as SearchLinkChatTurn[])
        : undefined;
      const fallbackProducts = Array.isArray(body.fallbackProducts)
        ? (body.fallbackProducts as Array<{
            id?: string;
            nombre: string;
            categoria: string;
            subcategoria?: string;
            descripcion: string;
            imagen_url?: string;
            url?: string;
          }>)
        : undefined;

      const isAdminAccount = isAdminTestEmail(authUser.email);
      if (!isAdminAccount) {
        const burst = consumeChatBurstRateLimit(`user:${userId}`);
        if (!burst.allowed) {
          res.setHeader('Retry-After', String(burst.retryAfterSeconds));
          return res.status(429).json({
            ok: false,
            rateLimited: true,
            error:
              locale === 'en'
                ? 'Too many chat requests in a short time. Please wait a moment.'
                : locale === 'pt'
                  ? 'Muitas consultas em pouco tempo. Aguarde um momento.'
                  : 'Demasiadas consultas en poco tiempo. Espera unos segundos.',
          });
        }
      }

      const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
      const dailyLimit = getSearchLinkIaDailyLimitForTier(planTier, isAdminAccount);
      const carriedChatUsed =
        !isAdminAccount && planTier === 'free'
          ? (await fetchUserFreeUsageLedger(authUser)).freeChatUsed
          : 0;

      const reservation = await reserveDailyChatAttemptPersistent({
        actorId: userId,
        headers: req.headers,
        remoteAddress: req.socket?.remoteAddress,
        carriedUsed: carriedChatUsed,
        dailyLimit,
      });
      if (!reservation.allowed) {
        return res.status(429).json({
          ok: false,
          dailyLimitReached: true,
          used: reservation.used,
          limit: reservation.limit,
          day: reservation.day,
          error:
            planTier !== 'free'
              ? locale === 'en'
                ? `You have reached your daily limit of ${reservation.limit} BotVex AI queries on the ${getPlanDisplayName(planTier)} plan.`
                : locale === 'pt'
                  ? `Você atingiu seu limite diário de ${reservation.limit} consultas no BotVex Asistente no plano ${getPlanDisplayName(planTier)}.`
                  : `Has alcanzado tu límite diario de ${reservation.limit} consultas de BotVex Asistente en el plan ${getPlanDisplayName(planTier)}.`
              : locale === 'en'
                ? 'Your daily limit has been reached. Upgrade to a premium plan.'
                : locale === 'pt'
                  ? 'Seu limite diário foi atingido. Mude para um plano premium.'
                  : 'Has alcanzado el límite diario. Pasa a un plan premium.',
        });
      }

      let headersSentAsStream = false;

      try {
        for await (const evt of streamSearchLinkChat({
          message,
          history,
          serviceSlug,
          apiKey,
          serviceName,
          organizationName,
          userId,
          locale,
          preferredReplyLanguage,
          fallbackProducts,
        })) {
          if (evt.type === 'error' && !headersSentAsStream) {
            await releaseDailyChatAttemptPersistent(reservation);
            return res.status(evt.status).json({
              ok: false,
              error: evt.error,
            });
          }

          if (!headersSentAsStream) {
            headersSentAsStream = true;
            res.setHeader('Set-Cookie', reservation.cookieHeader);
            res.status(200);
            res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache, no-transform');
            res.setHeader('Connection', 'keep-alive');
            res.flushHeaders?.();
          }

          const outgoingEvent =
            evt.type === 'done'
              ? {
                  ...evt,
                  dailyLimit: {
                    used: reservation.used,
                    limit: reservation.limit,
                    day: reservation.day,
                  },
                }
              : evt;

          res.write(`event: ${evt.type}\ndata: ${JSON.stringify(outgoingEvent)}\n\n`);
        }
      } catch {
        if (!headersSentAsStream) {
          await releaseDailyChatAttemptPersistent(reservation);
          return res.status(500).json({ ok: false, error: 'Sin respuesta del servidor.' });
        }
      }

      if (headersSentAsStream) {
        return res.end();
      }
      await releaseDailyChatAttemptPersistent(reservation);
      return res.status(500).json({ ok: false, error: 'Sin respuesta del servidor.' });
    },
  );

  app.get('/api/locale', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const detected = await detectLocaleFromRequest(
        req.headers,
        req.socket?.remoteAddress,
      );
      return res.json({
        ok: true,
        ...detected,
      });
    } catch {
      return res.json({
        ok: true,
        locale: 'en',
        countryCode: null,
        source: 'default',
      });
    }
  });

  app.options(['/api/v1/core', '/api/v1/catalog', '/api/v1/services/:slug'], (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Authorization, x-api-key, Content-Type, X-SearchLink-Signature, X-SearchLink-Secret, X-Quick-Security-Secret, X-SearchLink-Timestamp',
    );
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('X-Search-Link-Core', SEARCH_LINK_CORE_VERSION);
    return res.status(204).end();
  });

  app.get('/api/v1/core', (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Search-Link-Core', SEARCH_LINK_CORE_VERSION);
    return res.json(getSearchLinkCoreManifest(getRequestOrigin(req.headers)));
  });

  const handleCoreCatalogRequest = async (
    req: express.Request,
    res: express.Response,
    options?: {
      method: string;
      body: Record<string, unknown> | null;
      rawBody: string;
    },
  ) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Authorization, x-api-key, Content-Type, X-SearchLink-Signature, X-SearchLink-Secret, X-Quick-Security-Secret, X-SearchLink-Timestamp',
    );
    res.setHeader('X-Search-Link-Core', SEARCH_LINK_CORE_VERSION);
    res.setHeader('Cache-Control', 'no-store');

    const slugParam =
      typeof req.params.slug === 'string' ? req.params.slug.trim() : undefined;
    const params = extractCoreRequestParams(
      req.originalUrl,
      req.headers,
      slugParam,
      options,
    );
    const result = await resolveSearchLinkCoreEndpoint({
      ...params,
      enforceTrafficRules: true,
      clientIp: getClientIp(req.headers, req.socket?.remoteAddress),
    });

    if (!result.ok) {
      if (result.retryAfterSeconds) {
        res.setHeader('Retry-After', String(result.retryAfterSeconds));
      }
      return res.status(result.status).json({
        ok: false,
        system: SEARCH_LINK_CORE_NAME,
        version: SEARCH_LINK_CORE_VERSION,
        error: result.error,
      });
    }

    return res.json({
      ok: true,
      ...result.data,
    });
  };

  const isBrowserDocumentNavigation = (req: express.Request): boolean => {
    if (req.method !== 'GET') return false;
    if (req.headers['x-api-key'] || req.headers.authorization) return false;
    if (req.headers['sec-fetch-dest'] === 'document') return true;
    const acceptHeader =
      typeof req.headers.accept === 'string' ? req.headers.accept.toLowerCase() : '';
    return (
      acceptHeader.includes('text/html') &&
      !acceptHeader.includes('application/json')
    );
  };

  app.get(['/api/v1/catalog', '/api/v1/services/:slug'], async (req, res, next) => {
    if (req.params.slug && isBrowserDocumentNavigation(req)) {
      return next();
    }
    return handleCoreCatalogRequest(req, res, {
      method: 'GET',
      body: null,
      rawBody: '',
    });
  });

  app.get('/api/v1/browser-endpoint/:slug', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    const slug = typeof req.params.slug === 'string' ? req.params.slug : '';
    const apiKey =
      typeof req.query?.key === 'string'
        ? req.query.key
        : typeof req.query?.apiKey === 'string'
          ? req.query.apiKey
          : typeof req.query?.api_key === 'string'
            ? req.query.api_key
            : '';
    const query =
      typeof req.query?.q === 'string'
        ? req.query.q
        : typeof req.query?.search === 'string'
          ? req.query.search
          : typeof req.query?.buscar === 'string'
            ? req.query.buscar
            : '';
    const categoria =
      typeof req.query?.categoria === 'string'
        ? req.query.categoria
        : typeof req.query?.category === 'string'
          ? req.query.category
          : '';
    const subcategoria =
      typeof req.query?.subcategoria === 'string'
        ? req.query.subcategoria
        : typeof req.query?.subcategory === 'string'
          ? req.query.subcategory
          : '';
    const limitNum = Number(req.query?.limit);
    const offsetNum = Number(req.query?.offset);

    const resolution = await resolveBrowserEndpointAccess({
      slug,
      apiKey,
      accessToken: authUser?.accessToken,
      query,
      categoria,
      subcategoria,
      limit: Number.isFinite(limitNum) ? limitNum : undefined,
      offset: Number.isFinite(offsetNum) ? offsetNum : undefined,
    });

    if (!resolution.ok) {
      return res.json({
        ok: false,
        status: resolution.status,
        suspendMessage: resolution.suspendMessage,
        error: resolution.error,
      });
    }

    return res.json({
      ok: true,
      status: 200,
      data: resolution.data,
    });
  });

  app.post(
    ['/api/v1/catalog', '/api/v1/services/:slug'],
    express.raw({ type: '*/*', limit: '64kb' }),
    async (req, res) => {
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body.toString('utf8')
        : typeof req.body === 'string'
          ? req.body
          : '';
      let parsedBody: Record<string, unknown> | null = null;
      const trimmedRaw = rawBody.trim();
      if (trimmedRaw) {
        try {
          const decoded = JSON.parse(trimmedRaw);
          if (decoded && typeof decoded === 'object' && !Array.isArray(decoded)) {
            parsedBody = decoded as Record<string, unknown>;
          }
        } catch {
          return res.status(400).json({
            ok: false,
            system: SEARCH_LINK_CORE_NAME,
            version: SEARCH_LINK_CORE_VERSION,
            error: 'El cuerpo JSON de la petición POST no es válido.',
          });
        }
      }

      return handleCoreCatalogRequest(req, res, {
        method: 'POST',
        body: parsedBody,
        rawBody,
      });
    },
  );

  app.post('/api/agency/sync', express.json({ limit: '1mb' }), async (req, res) => {
    const body = (req.body || {}) as {
      serverUrl?: unknown;
      serviceScope?: unknown;
      secretKey?: unknown;
      eventType?: unknown;
      changedServiceId?: unknown;
      dedupeKey?: unknown;
      servicesFallback?: unknown;
    };

    const rawEventType: AgencySyncEventType =
      body.eventType === 'service.created' ||
      body.eventType === 'service.updated' ||
      body.eventType === 'resync'
        ? body.eventType
        : 'manual';

    const result = await executeAgencyServerSync(req.headers, {
      serverUrl: typeof body.serverUrl === 'string' ? body.serverUrl : '',
      serviceScope: typeof body.serviceScope === 'string' ? body.serviceScope : '',
      secretKey: typeof body.secretKey === 'string' ? body.secretKey : '',
      eventType: rawEventType,
      changedServiceId:
        typeof body.changedServiceId === 'string' ? body.changedServiceId : undefined,
      dedupeKey: typeof body.dedupeKey === 'string' ? body.dedupeKey : undefined,
      servicesFallback: Array.isArray(body.servicesFallback)
        ? (body.servicesFallback as AgencySyncFallbackService[])
        : undefined,
    });

    if (!result.ok) {
      return res.status(result.status).json(result);
    }

    return res.json(result);
  });

  app.post('/api/agency/disconnect', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = await executeAgencyServerDisconnect(req.headers);
    if (!result.ok) {
      return res.status(result.status).json(result);
    }
    return res.json(result);
  });

  app.post('/api/agency/test', express.json({ limit: '64kb' }), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = (req.body || {}) as {
      serverUrl?: unknown;
      catalogApiKey?: unknown;
    };
    const result = await executeAgencyServerTest(req.headers, {
      serverUrl: typeof body.serverUrl === 'string' ? body.serverUrl : undefined,
      catalogApiKey:
        typeof body.catalogApiKey === 'string' ? body.catalogApiKey : undefined,
    });
    if (!result.ok) {
      return res.status(result.status).json(result);
    }
    return res.json(result);
  });

  app.get('/api/account/sync-secret', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const result = await getOrCreateAccountSyncSecret(req.headers);
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.post('/api/account/sync-secret/rotate', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const result = await rotateAccountSyncSecret(req.headers);
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.get('/api/account/cloud-api-key', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiAccount({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }
    const persisted = await getOrCreatePersistentCloudApiKey({
      userId: auth.userId,
      email: auth.email,
      bearerToken: auth.bearerToken,
    });
    if (!persisted.ok) {
      return res.status(persisted.status).json(persisted);
    }
    return res.status(200).json({
      ok: true,
      ...persisted.summary,
      workerConfigured: Boolean(readCompressWorkerConfig()),
      r2Configured: isR2Configured(),
    });
  });

  app.post('/api/account/cloud-api-key/rotate', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiAccount({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }
    const persisted = await rotatePersistentCloudApiKey({
      userId: auth.userId,
      email: auth.email,
      bearerToken: auth.bearerToken,
    });
    if (!persisted.ok) {
      return res.status(persisted.status).json(persisted);
    }
    return res.status(200).json({
      ok: true,
      ...persisted.summary,
      workerConfigured: Boolean(readCompressWorkerConfig()),
      r2Configured: isR2Configured(),
    });
  });

  app.get('/api/account/cloud-api/usage', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiAccount({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }
    const result = await getPersistentCloudApiUsage({
      userId: auth.userId,
      bearerToken: auth.bearerToken,
    });
    if (!result.ok) {
      return res.status(result.status).json(result);
    }
    if (result.usage) {
      const isAdminAccount = isPanelAdminEmail(auth.email);
      const [audioUsage, textUsage, visionUsage] = await Promise.all([
        getPersistentCloudApiAudioUsage({
          userId: auth.userId,
          bearerToken: auth.bearerToken,
        }),
        isAdminAccount
          ? getPersistentCloudApiTextUsage({
              userId: auth.userId,
              bearerToken: auth.bearerToken,
            })
          : Promise.resolve(null),
        isAdminAccount
          ? getPersistentCloudApiVisionUsage({
              userId: auth.userId,
              bearerToken: auth.bearerToken,
            })
          : Promise.resolve(null),
      ]);
      const mergedUsage = {
        ...result.usage,
        ...(audioUsage ? audioUsage : {}),
        ...(isAdminAccount && textUsage ? textUsage : {}),
        ...(isAdminAccount && visionUsage ? visionUsage : {}),
      };
      return res.status(200).json({
        ok: true,
        usage: mergedUsage,
        audioWorkerConfigured: Boolean(readAudioWorkerConfig()),
        ...(isAdminAccount
          ? {
              textWorkerConfigured:
                getCloudTextStatus().configured.providersCount > 0,
              visionWorkerConfigured:
                getCloudVisionStatus().configured.providersCount > 0,
            }
          : {}),
      });
    }
    return res.status(200).json(result);
  });

  app.get('/api/account/cloud-api/bot-instructions', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiAccount({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }
    if (!isPanelAdminEmail(auth.email)) {
      return res.status(403).json({
        ok: false,
        code: 'text_preview_restricted',
        error: 'Las instrucciones del bot aún están en pruebas internas.',
      });
    }
    const result = await getPersistentCloudApiBotInstructions({
      userId: auth.userId,
      bearerToken: auth.bearerToken,
    });
    if (!result.ok) {
      return res.status(result.status).json(result);
    }
    return res.status(200).json({
      ok: true,
      ...result.data,
    });
  });

  const handleSaveCloudApiBotInstructions = async (
    req: express.Request,
    res: express.Response,
  ) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiAccount({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }
    if (!isPanelAdminEmail(auth.email)) {
      return res.status(403).json({
        ok: false,
        code: 'text_preview_restricted',
        error: 'Las instrucciones del bot aún están en pruebas internas.',
      });
    }
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const hasTextField = typeof body.instructions === 'string';
    const hasVisionField = typeof body.visionInstructions === 'string';
    if (!hasTextField && !hasVisionField) {
      return res.status(400).json({
        ok: false,
        code: 'invalid_instructions_payload',
        error: 'Envía instructions y/o visionInstructions como texto.',
      });
    }
    let instructions = hasTextField ? (body.instructions as string) : '';
    let visionInstructions = hasVisionField
      ? (body.visionInstructions as string)
      : undefined;
    if (!hasTextField || !hasVisionField) {
      const existing = await getPersistentCloudApiBotInstructions({
        userId: auth.userId,
        bearerToken: auth.bearerToken,
      });
      if (!existing.ok) {
        return res.status(existing.status).json(existing);
      }
      if (!hasTextField) {
        instructions = existing.data.instructions;
      }
      if (!hasVisionField) {
        visionInstructions = existing.data.visionInstructions;
      }
    }
    const result = await savePersistentCloudApiBotInstructions({
      userId: auth.userId,
      bearerToken: auth.bearerToken,
      instructions,
      visionInstructions,
    });
    if (!result.ok) {
      return res.status(result.status).json(result);
    }
    return res.status(200).json({
      ok: true,
      ...result.data,
    });
  };

  app.put(
    '/api/account/cloud-api/bot-instructions',
    express.json({ limit: '16kb' }),
    handleSaveCloudApiBotInstructions,
  );
  app.post(
    '/api/account/cloud-api/bot-instructions',
    express.json({ limit: '16kb' }),
    handleSaveCloudApiBotInstructions,
  );

  app.get('/api/account/cloud-api/images', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiAccount({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }
    const listed = await listPersistentCloudApiImages({
      userId: auth.userId,
      bearerToken: auth.bearerToken,
    });
    if (!listed.ok) {
      return res.status(listed.status).json(listed);
    }
    return res.status(200).json(listed);
  });

  app.delete('/api/account/cloud-api/images/:imageId', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiAccount({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }
    const deleted = await deletePersistentCloudApiImage({
      userId: auth.userId,
      bearerToken: auth.bearerToken,
      imageId: String(req.params.imageId || ''),
    });
    if (!deleted.ok) {
      return res.status(deleted.status).json(deleted);
    }
    if (deleted.deletedR2Key) {
      await deleteImageFromR2(deleted.deletedR2Key).catch(() => false);
    }
    return res.status(200).json(deleted);
  });

  app.post('/api/account/panel-gate/recovery', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const result = verifyPanelRecoveryAccess({
      headers: req.headers,
      remoteAddress: req.socket?.remoteAddress,
      pathname: body.pathname,
      recoveryToken: body.recoveryToken,
    });
    if (!result.ok && result.retryAfterSeconds) {
      res.setHeader('Retry-After', String(result.retryAfterSeconds));
    }
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.get('/api/account/panel-gate', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const result = await getPanelGateStatus(
      req.headers,
      req.socket?.remoteAddress,
    );
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.post('/api/account/panel-gate/unlock', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const result = await unlockPanelGate({
      headers: req.headers,
      remoteAddress: req.socket?.remoteAddress,
      password: body.password,
      totpCode: body.totpCode,
    });
    if (!result.ok && result.retryAfterSeconds) {
      res.setHeader('Retry-After', String(result.retryAfterSeconds));
    }
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.post('/api/account/panel-gate/verify', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const result = await verifyPanelGateSession(req.headers);
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.post('/api/account/panel-gate/lock', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const result = await lockPanelGateSession(req.headers);
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.get('/api/account/panel-gate/vault', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const result = await getPanelVaultStatus(
      req.headers,
      req.socket?.remoteAddress,
    );
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.post('/api/account/panel-gate/vault', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const result = await unlockPanelVault({
      headers: req.headers,
      remoteAddress: req.socket?.remoteAddress,
      accessKey: body.accessKey,
    });
    if (!result.ok && result.retryAfterSeconds) {
      res.setHeader('Retry-After', String(result.retryAfterSeconds));
    }
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.get('/api/account/panel-gate/users', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const rawPage = Number(req.query.page);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const result = await listPanelUsers({ headers: req.headers, page });
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.get('/api/account/panel-gate/user-detail', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const userId = typeof req.query.userId === 'string' ? req.query.userId : '';
    const result = await getPanelUserDetail({ headers: req.headers, userId });
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.post('/api/account/panel-gate/moderation', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const result = await applyPanelModerationAction({
      headers: req.headers,
      userId: body.userId,
      email: body.email,
      action: body.action,
      reasonCode: body.reasonCode,
    });
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.get('/api/account/panel-gate/pauses', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const result = await getPanelCorporatePauses({ headers: req.headers });
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.post('/api/account/panel-gate/pauses', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const result = await savePanelCorporatePauses({
      headers: req.headers,
      pauseStorage: body.pauseStorage,
      pauseUrl: body.pauseUrl,
      storageResumeAt: body.storageResumeAt,
      urlResumeAt: body.urlResumeAt,
    });
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.get('/api/account/panel-gate/suspended-services', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const result = await getPanelSuspendedServices({ headers: req.headers });
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.post('/api/account/panel-gate/suspended-services', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const result =
      body.action === 'remove'
        ? await removePanelSuspendedService({
            headers: req.headers,
            targetKey: body.targetKey,
          })
        : await addPanelSuspendedService({
            headers: req.headers,
            url: body.url,
          });
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.delete('/api/account/panel-gate/suspended-services', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const queryTarget =
      typeof req.query?.targetKey === 'string' ? req.query.targetKey : undefined;
    const result = await removePanelSuspendedService({
      headers: req.headers,
      targetKey: body.targetKey ?? queryTarget,
    });
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.get('/api/account/panel-gate/ai-models', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const result = await getPanelAiTestModels({ headers: req.headers });
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.post(
    '/api/account/panel-gate/ai-test',
    express.json({ type: 'application/json', limit: '12mb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const result = await runPanelAiVisionTest({
        headers: req.headers,
        agentId: body.agentId,
        dataBase64: body.dataBase64,
        mimeType: body.mimeType,
      });
      return res.status(result.ok ? 200 : result.status).json(result);
    },
  );

  app.get('/api/account/panel-gate/files', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const result = await getPanelFileBranchItems({ headers: req.headers });
    return res.status(result.ok ? 200 : result.status).json(result);
  });

  app.get('/api/account/panel-gate/files/download', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const fileId = typeof req.query?.id === 'string' ? req.query.id : '';
    const result = await resolvePanelFileBranchDownload({
      headers: req.headers,
      fileId,
    });
    if (!result.ok) {
      return res.status(result.status).json(result);
    }

    res.setHeader('Content-Type', result.entry.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.entry.filename}"`,
    );
    res.setHeader('Content-Length', String(result.sizeBytes));
    const stream = fs.createReadStream(result.resolvedPath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).json({ ok: false, error: 'Error al leer el archivo.' });
      } else {
        res.end();
      }
    });
    return stream.pipe(res);
  });

  app.post(
    '/api/webhooks/resend',
    express.raw({ type: '*/*', limit: '256kb' }),
    (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body.toString('utf8')
        : typeof req.body === 'string'
          ? req.body
          : '';
      const verified = verifyAndParseResendWebhook({
        headers: req.headers,
        rawBody,
      });
      if (!verified.ok) {
        return res
          .status(verified.status)
          .json({ ok: false, error: verified.error || 'Webhook rechazado.' });
      }
      return res.status(200).json({
        ok: true,
        received: true,
        type: verified.eventType || null,
      });
    },
  );

  app.get('/api/account/moderation-status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res
        .status(401)
        .json({ ok: false, error: 'Inicia sesión para continuar.' });
    }
    const moderation = await getAccountModerationForUser({
      userId: authUser.userId,
      email: authUser.email,
    });
    return res.status(200).json({ ok: true, moderation });
  });

  app.post('/api/account/welcome-email', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res
        .status(401)
        .json({ ok: false, error: 'Inicia sesión para continuar.' });
    }
    const outcome = await triggerWelcomeEmailForNewUser({
      userId: authUser.userId,
      fallbackEmail: authUser.email,
    });
    return res.status(200).json(outcome);
  });

  app.options('/api/v1/sync/pull', (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Authorization, x-sync-key, Content-Type',
    );
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Cache-Control', 'no-store');
    return res.sendStatus(204);
  });

  app.get('/api/v1/sync/pull', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const result = await executeSyncPullRequest({
      headers: req.headers,
      url: req.originalUrl || req.url,
    });
    if (!result.ok) {
      if (result.retryAfterSeconds) {
        res.setHeader('Retry-After', String(result.retryAfterSeconds));
      }
      return res.status(result.status).json({
        ok: false,
        error: result.error,
        ...(result.retryAfterSeconds
          ? { retry_after_seconds: result.retryAfterSeconds }
          : {}),
      });
    }
    return res.json({
      ok: true,
      meta: result.meta,
      ...result.payload,
    });
  });

  app.get('/api/v1/media/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiMediaApi({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }
    const status = await checkCompressWorkerHealth();
    return res.status(200).json(status);
  });

  app.post(
    '/api/v1/media/upload-ticket',
    async (req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const auth = await authorizeCloudApiMediaApi({ headers: req.headers });
      if (!auth.ok) {
        return res.status(auth.status).json(auth);
      }
      res.locals.adminMediaAuth = auth;
      return next();
    },
    express.json({ type: 'application/json', limit: '16kb' }),
    async (req, res) => {
      const auth = res.locals.adminMediaAuth as { ok: true; userId: string; email: string };
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const ticket = await issueMediaUploadTicket({
        ownerId: auth.userId,
        contentType: body.contentType,
        sizeBytes: body.sizeBytes,
        requestOrigin: getRequestOrigin(req.headers),
      });
      return res.status(ticket.ok ? 200 : ticket.status).json(ticket);
    },
  );

  app.post(
    '/api/v1/media/process',
    async (req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const auth = await authorizeCloudApiMediaApi({ headers: req.headers });
      if (!auth.ok) {
        return res.status(auth.status).json(auth);
      }
      res.locals.adminMediaAuth = auth;
      return next();
    },
    express.json({ type: 'application/json', limit: '6mb' }),
    express.raw({ type: 'image/*', limit: MAX_DIRECT_IMAGE_BYTES }),
    async (req, res) => {
      const auth = res.locals.adminMediaAuth as {
        ok: true;
        userId: string;
        email: string;
        cloudApiKey?: string;
      };

      const rawImageBuffer = Buffer.isBuffer(req.body) ? req.body : null;
      const body =
        !rawImageBuffer &&
        req.body &&
        typeof req.body === 'object' &&
        !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};

      const normalized = normalizeMediaProcessPayload({
        ownerId: auth.userId,
        body,
        rawImageBuffer,
        queryOptions: {
          mode: req.query?.mode ?? req.headers['x-botvex-mode'],
          maxWidth: req.query?.maxWidth ?? req.headers['x-botvex-max-width'],
          quality: req.query?.quality ?? req.headers['x-botvex-quality'],
          responseFormat:
            req.query?.responseFormat ?? req.headers['x-botvex-response-format'],
          replaceImageId:
            req.query?.replaceImageId ?? req.headers['x-botvex-replace-image-id'],
          replaceR2Key:
            req.query?.replaceR2Key ?? req.headers['x-botvex-replace-r2-key'],
        },
        acceptHeader: String(req.headers.accept || ''),
      });
      if (!normalized.ok) {
        return res.status(normalized.status).json(normalized);
      }

      let measuredInputBytes = normalized.value.inputByteLength;
      if (normalized.value.sourceKey) {
        const tempMeta = await verifyImageObjectExistsInR2(
          normalized.value.sourceKey,
        );
        if (!tempMeta.exists) {
          return res.status(404).json({
            ok: false,
            error: 'La imagen temporal no existe en R2.',
          });
        }
        measuredInputBytes = tempMeta.sizeBytes;
      }

      const quotaDecision = await authorizeCloudApiMediaQuota({
        rawKey: auth.cloudApiKey,
        userId: auth.userId,
        mode: normalized.value.mode,
        inputBytes: measuredInputBytes,
        replaceImageId: normalized.value.replaceImageId || undefined,
        replaceR2Key: normalized.value.replaceR2Key || undefined,
      });
      if (!quotaDecision.ok) {
        if (quotaDecision.retryAfterSeconds) {
          res.setHeader('Retry-After', String(quotaDecision.retryAfterSeconds));
        }
        return res.status(quotaDecision.status).json(quotaDecision);
      }

      const result = await processMediaViaWorker({
        ownerId: auth.userId,
        input: normalized.value,
      });
      if (!result.ok) {
        return res.status(result.status).json(result);
      }

      const recorded = await recordCloudApiMediaCompression({
        userId: auth.userId,
        mode: result.mode,
        r2Key: result.mode === 'r2' ? result.key : undefined,
        publicUrl: result.mode === 'r2' ? result.url : undefined,
        width: result.width,
        height: result.height,
        bytesBefore: result.bytesBefore,
        bytesAfter: result.bytesAfter,
        savingsPercent: result.savingsPercent,
        replaceImageId: quotaDecision.replaceTargetId || undefined,
      });

      if (!recorded.ok) {
        if (result.mode === 'r2' && result.key) {
          void deleteImageFromR2(result.key).catch(() => false);
        }
        return res.status(recorded.status || 413).json({
          ok: false,
          code: recorded.code,
          error: recorded.error || 'Almacenamiento insuficiente en tu plan.',
        });
      }

      if (recorded.replacedR2Key && recorded.replacedR2Key !== result.key) {
        void deleteImageFromR2(recorded.replacedR2Key).catch(() => false);
      }

      if (
        result.mode === 'binary' &&
        normalized.value.responseFormat === 'binary' &&
        result.dataBase64
      ) {
        const webpBuffer = Buffer.from(result.dataBase64, 'base64');
        res.status(200);
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('X-BotVex-Width', String(result.width));
        res.setHeader('X-BotVex-Height', String(result.height));
        res.setHeader('X-BotVex-Bytes-Before', String(result.bytesBefore));
        res.setHeader('X-BotVex-Bytes-After', String(result.bytesAfter));
        res.setHeader('X-BotVex-Savings-Percent', String(result.savingsPercent));
        res.setHeader('X-BotVex-Temp-Deleted', String(result.tempDeleted));
        return res.send(webpBuffer);
      }

      return res.status(200).json({
        ...result,
        ...(recorded.imageId ? { imageId: recorded.imageId } : {}),
        ...(recorded.replacedR2Key ? { replacedR2Key: recorded.replacedR2Key } : {}),
        ...(typeof recorded.storageUsedBytes === 'number'
          ? {
              storageUsedBytes: recorded.storageUsedBytes,
              storageLimitBytes: recorded.storageLimitBytes,
            }
          : {}),
        ...(typeof recorded.compressionsMonth === 'number'
          ? {
              compressionsMonth: recorded.compressionsMonth,
              monthlyCompressionsLimit: recorded.monthlyCompressionsLimit,
            }
          : {}),
      });
    },
  );

  app.delete(
    '/api/v1/media/image',
    async (req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const auth = await authorizeCloudApiMediaApi({ headers: req.headers });
      if (!auth.ok) {
        return res.status(auth.status).json(auth);
      }
      res.locals.adminMediaAuth = auth;
      return next();
    },
    express.json({ type: 'application/json', limit: '16kb' }),
    async (req, res) => {
      const auth = res.locals.adminMediaAuth as { ok: true; userId: string; email: string };
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const imageId = String(
        body.imageId ?? req.query?.imageId ?? '',
      ).trim();
      const r2Key = String(body.r2Key ?? req.query?.r2Key ?? '').trim();

      const deleted = await deleteCloudApiStoredImage({
        userId: auth.userId,
        imageId: imageId || undefined,
        r2Key: r2Key || undefined,
      });
      if (!deleted.ok) {
        return res.status(deleted.status).json(deleted);
      }
      if (deleted.deletedR2Key) {
        await deleteImageFromR2(deleted.deletedR2Key).catch(() => false);
      }
      return res.status(200).json(deleted);
    },
  );

  // Cloud API Audio Transcription endpoints (vercel-audio) — available across all plans with quotas
  app.get('/api/v1/audio/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiAudioApi({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }
    const status = await checkAudioWorkerHealth();
    return res.status(200).json(status);
  });

  app.post(
    '/api/v1/audio/upload-ticket',
    async (req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const auth = await authorizeCloudApiAudioApi({ headers: req.headers });
      if (!auth.ok) {
        return res.status(auth.status).json(auth);
      }
      res.locals.adminAudioAuth = auth;
      return next();
    },
    express.json({ type: 'application/json', limit: '16kb' }),
    async (req, res) => {
      const auth = res.locals.adminAudioAuth as { ok: true; userId: string; email: string };
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const ticket = await issueAudioUploadTicket({
        ownerId: auth.userId,
        contentType: body.contentType,
        sizeBytes: body.sizeBytes,
      });
      return res.status(ticket.ok ? 200 : ticket.status).json(ticket);
    },
  );

  app.post(
    '/api/v1/audio/transcribe',
    async (req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const auth = await authorizeCloudApiAudioApi({ headers: req.headers });
      if (!auth.ok) {
        return res.status(auth.status).json(auth);
      }
      res.locals.adminAudioAuth = auth;
      return next();
    },
    express.json({ type: 'application/json', limit: '6mb' }),
    express.raw({
      type: ['audio/*', 'application/octet-stream'],
      limit: MAX_DIRECT_AUDIO_BYTES,
    }),
    express.raw({
      type: 'multipart/form-data',
      limit: MAX_MULTIPART_AUDIO_REQUEST_BYTES,
    }),
    async (req, res) => {
      const auth = res.locals.adminAudioAuth as {
        ok: true;
        userId: string;
        email: string;
        cloudApiKey?: string;
      };

      const contentTypeHeader = String(req.headers['content-type'] || '');
      const isMultipart = contentTypeHeader.toLowerCase().includes('multipart/form-data');

      let rawAudioBuffer: Buffer | null = null;
      let body: Record<string, unknown> = {};

      if (isMultipart && Buffer.isBuffer(req.body)) {
        const parsedForm = parseMultipartAudioFormData(req.body, contentTypeHeader);
        rawAudioBuffer = parsedForm.fileBuffer;
        body = parsedForm.fields;
      } else if (Buffer.isBuffer(req.body)) {
        rawAudioBuffer = req.body;
      } else if (
        req.body &&
        typeof req.body === 'object' &&
        !Array.isArray(req.body)
      ) {
        body = req.body as Record<string, unknown>;
      }

      const normalized = normalizeAudioTranscribePayload({
        ownerId: auth.userId,
        body,
        rawAudioBuffer,
        queryOptions: {
          language: req.query?.language ?? req.headers['x-botvex-language'],
          prompt: req.query?.prompt ?? req.headers['x-botvex-prompt'],
        },
      });
      if (!normalized.ok) {
        return res.status(normalized.status).json(normalized);
      }

      let measuredInputBytes = normalized.value.inputByteLength;
      if (normalized.value.sourceKey) {
        const tempMeta = await verifyAudioObjectExistsInR2(normalized.value.sourceKey);
        if (!tempMeta.exists) {
          return res.status(404).json({
            ok: false,
            error: 'El audio temporal no existe en R2.',
          });
        }
        measuredInputBytes = tempMeta.sizeBytes;
      }

      const quotaDecision = await authorizeCloudApiAudioQuota({
        rawKey: auth.cloudApiKey,
        userId: auth.userId,
        inputBytes: measuredInputBytes,
      });
      if (!quotaDecision.ok) {
        if (quotaDecision.retryAfterSeconds) {
          res.setHeader('Retry-After', String(quotaDecision.retryAfterSeconds));
        }
        return res.status(quotaDecision.status).json(quotaDecision);
      }

      const result = await transcribeAudioViaWorker({
        ownerId: auth.userId,
        input: normalized.value,
      });
      if (!result.ok) {
        return res.status(result.status).json(result);
      }

      const recorded = await recordCloudApiAudioUsage({
        userId: auth.userId,
        seconds: result.seconds,
      });

      const audioSecondsLimit =
        typeof recorded.monthlyAudioSecondsLimit === 'number' &&
        recorded.monthlyAudioSecondsLimit > 0
          ? recorded.monthlyAudioSecondsLimit
          : quotaDecision.monthlyAudioSecondsLimit;
      const audioSecondsUsed =
        typeof recorded.audioSecondsUsed === 'number'
          ? recorded.audioSecondsUsed
          : undefined;

      return res.status(200).json({
        ...result,
        ...(typeof audioSecondsUsed === 'number' && typeof audioSecondsLimit === 'number'
          ? {
              usage: {
                audioSecondsMonth: audioSecondsUsed,
                audioSecondsLimit,
                audioSecondsRemaining: Math.max(
                  0,
                  Math.round((audioSecondsLimit - audioSecondsUsed) * 100) / 100,
                ),
              },
            }
          : {}),
      });
    },
  );

  // Admin-only Cloud API Text endpoints (preview until global launch)
  app.get('/api/v1/text/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiTextApi({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }
    return res.status(200).json(getCloudTextStatus());
  });

  const handleCloudTextChat = async (
    req: express.Request,
    res: express.Response,
  ) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiTextApi({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};

    const preCheck = normalizeCloudTextRequest(body);
    if (!preCheck.ok) {
      return res.status(preCheck.status).json(preCheck);
    }

    const quotaDecision = await authorizeCloudApiTextQuota({
      rawKey: auth.cloudApiKey,
      userId: auth.userId,
      estimatedInputTokens: preCheck.value.estimatedInputTokens,
    });
    if (!quotaDecision.ok) {
      if (quotaDecision.retryAfterSeconds) {
        res.setHeader('Retry-After', String(quotaDecision.retryAfterSeconds));
      }
      return res.status(quotaDecision.status).json(quotaDecision);
    }

    const normalized =
      typeof quotaDecision.maxTextOutputTokens === 'number' &&
      quotaDecision.maxTextOutputTokens > 0
        ? normalizeCloudTextRequest(body, {
            planMaxOutputTokens: quotaDecision.maxTextOutputTokens,
          })
        : preCheck;
    if (!normalized.ok) {
      return res.status(normalized.status).json(normalized);
    }

    const savedInstructions = await getCloudApiBotInstructionsByUserId(
      auth.userId,
    );
    const mergedMessages = mergeBotInstructionsIntoMessages(
      normalized.value.messages,
      savedInstructions,
    );
    const finalInput =
      mergedMessages === normalized.value.messages
        ? normalized.value
        : {
            ...normalized.value,
            messages: mergedMessages,
            estimatedInputTokens: mergedMessages.reduce(
              (acc, msg) => acc + estimateTextTokens(msg.content) + 4,
              0,
            ),
          };

    const result = await generateCloudTextWithFailover({
      input: finalInput,
    });
    if (!result.ok) {
      return res.status(result.status).json(result);
    }

    const recorded = await recordCloudApiTextUsage({
      userId: auth.userId,
      promptTokens: result.usage.promptTokens,
      completionTokens: result.usage.completionTokens,
    });

    const textTokensLimit =
      typeof recorded.monthlyTextTokensLimit === 'number' &&
      recorded.monthlyTextTokensLimit > 0
        ? recorded.monthlyTextTokensLimit
        : quotaDecision.monthlyTextTokensLimit;
    const textTokensUsed =
      typeof recorded.textTokensUsed === 'number'
        ? recorded.textTokensUsed
        : undefined;

    return res.status(200).json({
      ...result,
      ...(typeof textTokensUsed === 'number' &&
      typeof textTokensLimit === 'number'
        ? {
            quota: {
              textTokensMonth: textTokensUsed,
              textTokensLimit,
              textTokensRemaining: Math.max(0, textTokensLimit - textTokensUsed),
            },
          }
        : {}),
    });
  };

  app.post('/api/v1/text/chat', express.json({ limit: '256kb' }), handleCloudTextChat);
  app.post('/api/v1/text/generate', express.json({ limit: '256kb' }), handleCloudTextChat);

  // Admin-only Cloud API Vision endpoints (preview until audit & global launch)
  app.get('/api/v1/vision/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const auth = await authorizeCloudApiVisionApi({ headers: req.headers });
    if (!auth.ok) {
      return res.status(auth.status).json(auth);
    }
    return res.status(200).json(getCloudVisionStatus());
  });

  app.post(
    '/api/v1/vision/upload-ticket',
    async (req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const auth = await authorizeCloudApiVisionApi({ headers: req.headers });
      if (!auth.ok) {
        return res.status(auth.status).json(auth);
      }
      res.locals.adminVisionAuth = auth;
      return next();
    },
    express.json({ type: 'application/json', limit: '16kb' }),
    async (req, res) => {
      const auth = res.locals.adminVisionAuth as {
        ok: true;
        userId: string;
        email: string;
        cloudApiKey?: string;
      };
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : {};
      const normalizedMime = normalizeVisionMimeType(body.contentType);
      if (!ALLOWED_VISION_MIME_TYPES.has(normalizedMime)) {
        return res.status(415).json({
          ok: false,
          code: 'UNSUPPORTED_IMAGE_TYPE',
          error: 'Solo se admiten imágenes JPG, PNG, WebP o GIF.',
        });
      }
      const requestedSize = Number(body.sizeBytes);
      if (!Number.isFinite(requestedSize) || requestedSize <= 0) {
        return res.status(400).json({
          ok: false,
          code: 'INVALID_FILE_SIZE',
          error: 'Indica sizeBytes mayor que cero.',
        });
      }
      if (requestedSize > MAX_VISION_TICKET_BYTES) {
        return res.status(413).json({
          ok: false,
          code: 'VISION_FILE_TOO_LARGE',
          error: 'La imagen supera el máximo permitido (10 MB).',
        });
      }
      const quotaDecision = await authorizeCloudApiVisionQuota({
        rawKey: auth.cloudApiKey,
        userId: auth.userId,
        fileBytes: requestedSize,
      });
      if (!quotaDecision.ok) {
        if (quotaDecision.retryAfterSeconds) {
          res.setHeader('Retry-After', String(quotaDecision.retryAfterSeconds));
        }
        return res.status(quotaDecision.status).json(quotaDecision);
      }
      const ticket = await issueVisionUploadTicket({
        ownerId: auth.userId,
        contentType: body.contentType,
        sizeBytes: body.sizeBytes,
        maxAllowedBytes: quotaDecision.maxVisionFileBytes ?? MAX_VISION_TICKET_BYTES,
      });
      return res.status(ticket.ok ? 200 : ticket.status).json(ticket);
    },
  );

  app.post(
    '/api/v1/vision/analyze',
    async (req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const auth = await authorizeCloudApiVisionApi({ headers: req.headers });
      if (!auth.ok) {
        return res.status(auth.status).json(auth);
      }
      res.locals.adminVisionAuth = auth;
      return next();
    },
    express.json({ type: 'application/json', limit: '6mb' }),
    express.raw({
      type: ['image/*', 'application/octet-stream'],
      limit: MAX_DIRECT_VISION_BYTES,
    }),
    express.raw({
      type: 'multipart/form-data',
      limit: MAX_MULTIPART_VISION_REQUEST_BYTES,
    }),
    async (req, res) => {
      const auth = res.locals.adminVisionAuth as {
        ok: true;
        userId: string;
        email: string;
        cloudApiKey?: string;
      };

      const contentTypeHeader = String(req.headers['content-type'] || '');
      const isMultipart = contentTypeHeader
        .toLowerCase()
        .includes('multipart/form-data');

      let imageBuffer: Buffer | null = null;
      let imageMimeType = '';
      let imageSource: 'binary' | 'multipart' | 'base64' | 'url' | 'r2_temp' =
        'binary';
      let fields: Record<string, unknown> = {};
      let tempCleanup: (() => Promise<void>) | null = null;

      try {
        if (isMultipart && Buffer.isBuffer(req.body)) {
          const parsedForm = parseMultipartVisionFormData(
            req.body,
            contentTypeHeader,
          );
          imageBuffer = parsedForm.fileBuffer;
          fields = parsedForm.fields;
          imageSource = 'multipart';
        } else if (Buffer.isBuffer(req.body)) {
          imageBuffer = req.body;
          fields =
            req.query && typeof req.query === 'object'
              ? (req.query as Record<string, unknown>)
              : {};
          imageSource = 'binary';
        } else if (
          req.body &&
          typeof req.body === 'object' &&
          !Array.isArray(req.body)
        ) {
          fields = req.body as Record<string, unknown>;
        }

        const prompt =
          typeof fields.prompt === 'string'
            ? fields.prompt
            : typeof fields.message === 'string'
              ? fields.message
              : typeof fields.question === 'string'
                ? fields.question
                : undefined;
        const systemPrompt =
          typeof fields.systemPrompt === 'string'
            ? fields.systemPrompt
            : typeof fields.system_prompt === 'string'
              ? fields.system_prompt
              : typeof fields.instructions === 'string'
                ? fields.instructions
                : undefined;
        const rawMaxTokens = fields.maxTokens ?? fields.max_tokens;
        const rawTemperature = fields.temperature;
        const jsonMode =
          fields.jsonMode === true ||
          fields.jsonMode === 'true' ||
          fields.json_mode === true ||
          fields.json_mode === 'true';

        let quotaDecision;

        if (imageBuffer && imageBuffer.length > 0) {
          if (imageBuffer.length > MAX_DIRECT_VISION_BYTES) {
            return res.status(413).json({
              ok: false,
              code: 'VISION_FILE_TOO_LARGE',
              error: 'La imagen directa supera 4 MB. Usa /api/v1/vision/upload-ticket para archivos más grandes.',
            });
          }
          const detected = detectImageMagicFormat(imageBuffer);
          if (
            !detected ||
            !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(
              detected.contentType,
            )
          ) {
            return res.status(415).json({
              ok: false,
              code: 'UNSUPPORTED_IMAGE_TYPE',
              error: 'Solo se admiten imágenes JPG, PNG, WebP o GIF válidas.',
            });
          }
          imageMimeType = detected.contentType;

          quotaDecision = await authorizeCloudApiVisionQuota({
            rawKey: auth.cloudApiKey,
            userId: auth.userId,
            fileBytes: imageBuffer.length,
          });
          if (!quotaDecision.ok) {
            if (quotaDecision.retryAfterSeconds) {
              res.setHeader(
                'Retry-After',
                String(quotaDecision.retryAfterSeconds),
              );
            }
            return res.status(quotaDecision.status).json(quotaDecision);
          }
        } else if (typeof fields.sourceKey === 'string' && fields.sourceKey.trim()) {
          if (!doesTempVisionKeyBelongToOwner(fields.sourceKey.trim(), auth.userId)) {
            return res.status(403).json({
              ok: false,
              code: 'INVALID_SOURCE_KEY',
              error: 'El sourceKey no es válido o no pertenece a tu cuenta.',
            });
          }
          quotaDecision = await authorizeCloudApiVisionQuota({
            rawKey: auth.cloudApiKey,
            userId: auth.userId,
            fileBytes: 0,
          });
          if (!quotaDecision.ok) {
            if (quotaDecision.retryAfterSeconds) {
              res.setHeader(
                'Retry-After',
                String(quotaDecision.retryAfterSeconds),
              );
            }
            return res.status(quotaDecision.status).json(quotaDecision);
          }
          const loaded = await loadAndCleanupTempVisionImage(
            fields.sourceKey,
            auth.userId,
            quotaDecision.maxVisionFileBytes ?? MAX_VISION_TICKET_BYTES,
          );
          if (!loaded.ok) {
            return res.status(loaded.status).json(loaded);
          }
          imageBuffer = loaded.buffer;
          imageMimeType = loaded.mimeType;
          tempCleanup = loaded.cleanup;
          imageSource = 'r2_temp';
        } else if (
          typeof fields.imageBase64 === 'string' ||
          typeof fields.image_base64 === 'string'
        ) {
          const decoded = decodeBase64VisionImage(
            fields.imageBase64 ?? fields.image_base64,
          );
          if (!decoded.ok) {
            return res.status(decoded.status).json(decoded);
          }
          quotaDecision = await authorizeCloudApiVisionQuota({
            rawKey: auth.cloudApiKey,
            userId: auth.userId,
            fileBytes: decoded.buffer.length,
          });
          if (!quotaDecision.ok) {
            if (quotaDecision.retryAfterSeconds) {
              res.setHeader(
                'Retry-After',
                String(quotaDecision.retryAfterSeconds),
              );
            }
            return res.status(quotaDecision.status).json(quotaDecision);
          }
          imageBuffer = decoded.buffer;
          imageMimeType = decoded.mimeType;
          imageSource = 'base64';
        } else if (
          typeof fields.imageUrl === 'string' ||
          typeof fields.image_url === 'string'
        ) {
          quotaDecision = await authorizeCloudApiVisionQuota({
            rawKey: auth.cloudApiKey,
            userId: auth.userId,
            fileBytes: 0,
          });
          if (!quotaDecision.ok) {
            if (quotaDecision.retryAfterSeconds) {
              res.setHeader(
                'Retry-After',
                String(quotaDecision.retryAfterSeconds),
              );
            }
            return res.status(quotaDecision.status).json(quotaDecision);
          }
          const downloaded = await downloadSafeRemoteVisionImage(
            String(fields.imageUrl ?? fields.image_url),
            quotaDecision.maxVisionFileBytes ?? MAX_VISION_TICKET_BYTES,
          );
          if (!downloaded.ok) {
            return res.status(downloaded.status).json(downloaded);
          }
          imageBuffer = downloaded.buffer;
          imageMimeType = downloaded.mimeType;
          imageSource = 'url';
        } else {
          return res.status(400).json({
            ok: false,
            error:
              'Envía una imagen como binario, multipart/form-data, "imageBase64", "imageUrl" o "sourceKey".',
          });
        }

        const savedVisionInstructions =
          await getCloudApiVisionInstructionsByUserId(auth.userId);

        const result = await analyzeCloudVisionWithFailover({
          imageBuffer,
          mimeType: imageMimeType,
          source: imageSource,
          prompt,
          systemPrompt,
          savedVisionInstructions,
          maxTokens:
            rawMaxTokens !== undefined ? Number(rawMaxTokens) : undefined,
          temperature:
            rawTemperature !== undefined ? Number(rawTemperature) : undefined,
          jsonMode,
          planMaxOutputTokens: quotaDecision.maxVisionOutputTokens,
        });

        if (!result.ok) {
          return res.status(result.status).json(result);
        }

        const recorded = await recordCloudApiVisionUsage({
          userId: auth.userId,
          promptTokens: result.usage.promptTokens,
          completionTokens: result.usage.completionTokens,
        });

        const visionImagesLimit =
          typeof recorded.monthlyVisionImagesLimit === 'number' &&
          recorded.monthlyVisionImagesLimit > 0
            ? recorded.monthlyVisionImagesLimit
            : quotaDecision.monthlyVisionImagesLimit;
        const visionImagesUsed =
          typeof recorded.visionImagesUsed === 'number'
            ? recorded.visionImagesUsed
            : undefined;

        return res.status(200).json({
          ...result,
          ...(typeof visionImagesUsed === 'number' &&
          typeof visionImagesLimit === 'number'
            ? {
                quota: {
                  visionImagesMonth: visionImagesUsed,
                  visionImagesLimit,
                  visionImagesRemaining: Math.max(
                    0,
                    visionImagesLimit - visionImagesUsed,
                  ),
                },
              }
            : {}),
        });
      } finally {
        if (tempCleanup) {
          await tempCleanup();
        }
      }
    },
  );

  app.post('/api/v1/sync/pull', express.json({ limit: '16kb' }), async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : null;
    const result = await executeSyncPullRequest({
      headers: req.headers,
      url: req.originalUrl || req.url,
      body,
    });
    if (!result.ok) {
      if (result.retryAfterSeconds) {
        res.setHeader('Retry-After', String(result.retryAfterSeconds));
      }
      return res.status(result.status).json({
        ok: false,
        error: result.error,
        ...(result.retryAfterSeconds
          ? { retry_after_seconds: result.retryAfterSeconds }
          : {}),
      });
    }
    return res.json({
      ok: true,
      meta: result.meta,
      ...result.payload,
    });
  });

  app.get('/api/account/quota', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'Inicia sesión para consultar tu cuota.' });
    }
    const syncedUser = await reconcileCreemSubscriptionIfNeeded(authUser);
    const summary = await getUserQuotaSummary(syncedUser);
    return res.json(summary);
  });

  app.get('/api/account/instructions', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'Inicia sesión para continuar.' });
    }
    try {
      const detected = await detectAiResponseLocaleFromRequest(
        req.headers,
        req.socket?.remoteAddress,
      );
      return res.json({
        ok: true,
        countryCode: detected.countryCode,
      });
    } catch {
      return res.json({
        ok: true,
        countryCode: null,
      });
    }
  });

  app.post('/api/notifications/pull', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    const notifications = pullServerNotifications(authUser.userId);
    return res.json({
      ok: true,
      items: notifications,
      notifications,
    });
  });

  app.post('/api/account/r2-purge', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    const result = await purgeAllUserR2Images(authUser);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json(result);
  });

  app.post(
    '/api/account/services/delete',
    express.json({ limit: '16kb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const authUser = await verifySupabaseBearerUser(req.headers);
      if (!authUser) {
        return res.status(401).json({ error: 'No autorizado.' });
      }
      const rawServiceId =
        typeof req.body?.serviceId === 'string' ? req.body.serviceId.trim() : '';
      if (!rawServiceId) {
        return res.status(400).json({ error: 'Falta el identificador del servicio.' });
      }
      const result = await deleteUserCoreService(authUser, rawServiceId);
      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      return res.json(result);
    },
  );

  app.post(
    '/api/account/services/images/delete',
    express.json({ limit: '16kb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const authUser = await verifySupabaseBearerUser(req.headers);
      if (!authUser) {
        return res.status(401).json({ error: 'No autorizado.' });
      }
      const rawServiceId =
        typeof req.body?.serviceId === 'string' ? req.body.serviceId.trim() : '';
      const rawProductId =
        typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
      const rawPosition =
        typeof req.body?.productPosition === 'number' &&
        Number.isFinite(req.body.productPosition)
          ? Math.trunc(req.body.productPosition)
          : undefined;
      if (!rawServiceId || !rawProductId) {
        return res.status(400).json({
          error: 'Falta el identificador del servicio o del producto.',
        });
      }
      const result = await deleteServiceProductImageForUser(authUser, {
        serviceId: rawServiceId,
        productId: rawProductId,
        productPosition: rawPosition,
      });
      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      return res.json(result);
    },
  );

  app.get('/api/account/services/images/download', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    const rawServiceId =
      typeof req.query?.serviceId === 'string' ? req.query.serviceId.trim() : '';
    const rawProductId =
      typeof req.query?.productId === 'string' ? req.query.productId.trim() : '';
    if (!rawServiceId || !rawProductId) {
      return res.status(400).json({
        error: 'Falta el identificador del servicio o del producto.',
      });
    }
    const result = await downloadServiceProductImageForUser(authUser, {
      serviceId: rawServiceId,
      productId: rawProductId,
    });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    return res.send(result.buffer);
  });

  app.get('/api/account/services/traffic-metrics', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    const rawServiceId =
      typeof req.query?.serviceId === 'string' ? req.query.serviceId.trim() : '';
    const result = await getServiceTrafficMetricsForUser(authUser, rawServiceId);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json(result);
  });

  app.get('/api/account/services/traffic-limits', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    const rawServiceId =
      typeof req.query?.serviceId === 'string' ? req.query.serviceId.trim() : '';
    const result = await getServiceTrafficLimitsForUser(authUser, rawServiceId);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json(result);
  });

  app.post(
    '/api/account/services/traffic-limits',
    express.json({ limit: '16kb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const authUser = await verifySupabaseBearerUser(req.headers);
      if (!authUser) {
        return res.status(401).json({ error: 'No autorizado.' });
      }
      const body = (req.body || {}) as {
        serviceId?: unknown;
        perMinuteLimit?: unknown;
        perHourLimit?: unknown;
        dailyLimit?: unknown;
        antiBurstEnabled?: unknown;
        quickSecurityEnabled?: unknown;
      };
      const serviceId =
        typeof body.serviceId === 'string' ? body.serviceId.trim() : '';
      const perMinuteLimit =
        typeof body.perMinuteLimit === 'number' &&
        Number.isFinite(body.perMinuteLimit)
          ? body.perMinuteLimit
          : body.perMinuteLimit !== undefined &&
              body.perMinuteLimit !== null &&
              body.perMinuteLimit !== '' &&
              Number.isFinite(Number(body.perMinuteLimit))
            ? Number(body.perMinuteLimit)
            : undefined;
      const perHourLimit =
        typeof body.perHourLimit === 'number' && Number.isFinite(body.perHourLimit)
          ? body.perHourLimit
          : body.perHourLimit !== undefined &&
              body.perHourLimit !== null &&
              body.perHourLimit !== '' &&
              Number.isFinite(Number(body.perHourLimit))
            ? Number(body.perHourLimit)
            : undefined;
      const dailyLimit =
        typeof body.dailyLimit === 'number' && Number.isFinite(body.dailyLimit)
          ? body.dailyLimit
          : body.dailyLimit !== undefined &&
              body.dailyLimit !== null &&
              body.dailyLimit !== '' &&
              Number.isFinite(Number(body.dailyLimit))
            ? Number(body.dailyLimit)
            : undefined;
      const antiBurstEnabled =
        typeof body.antiBurstEnabled === 'boolean'
          ? body.antiBurstEnabled
          : undefined;
      const quickSecurityEnabled =
        typeof body.quickSecurityEnabled === 'boolean'
          ? body.quickSecurityEnabled
          : undefined;

      const result = await saveServiceTrafficLimitsForUser(authUser, {
        serviceId,
        perMinuteLimit,
        perHourLimit,
        dailyLimit,
        antiBurstEnabled,
        quickSecurityEnabled,
      });
      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      return res.json(result);
    },
  );

  app.post(
    '/api/account/services/traffic-limits/rotate-secret',
    express.json({ limit: '16kb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const authUser = await verifySupabaseBearerUser(req.headers);
      if (!authUser) {
        return res.status(401).json({ error: 'No autorizado.' });
      }
      const rawServiceId =
        typeof req.body?.serviceId === 'string' ? req.body.serviceId.trim() : '';
      const result = await rotateQuickSecuritySecretForUser(authUser, rawServiceId);
      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      return res.json(result);
    },
  );

  app.get('/api/account/services/traffic-suspend', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    const rawServiceId =
      typeof req.query?.serviceId === 'string' ? req.query.serviceId.trim() : '';
    const result = await getServiceTrafficSuspendForUser(authUser, rawServiceId);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json(result);
  });

  app.post(
    '/api/account/services/traffic-suspend',
    express.json({ limit: '16kb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const authUser = await verifySupabaseBearerUser(req.headers);
      if (!authUser) {
        return res.status(401).json({ error: 'No autorizado.' });
      }
      const body = (req.body || {}) as {
        serviceId?: unknown;
        isSuspended?: unknown;
        autoResumeEnabled?: unknown;
        durationSeconds?: unknown;
        customMessageEnabled?: unknown;
        suspendMessage?: unknown;
        preserveTimer?: unknown;
        preserveMessage?: unknown;
      };
      const serviceId =
        typeof body.serviceId === 'string' ? body.serviceId.trim() : '';
      const result = await saveServiceTrafficSuspendForUser(authUser, {
        serviceId,
        isSuspended: body.isSuspended === true,
        autoResumeEnabled:
          typeof body.autoResumeEnabled === 'boolean'
            ? body.autoResumeEnabled
            : undefined,
        durationSeconds:
          typeof body.durationSeconds === 'number'
            ? body.durationSeconds
            : body.durationSeconds === null
              ? null
              : undefined,
        customMessageEnabled:
          typeof body.customMessageEnabled === 'boolean'
            ? body.customMessageEnabled
            : undefined,
        suspendMessage:
          typeof body.suspendMessage === 'string'
            ? body.suspendMessage
            : undefined,
        preserveTimer: body.preserveTimer === true,
        preserveMessage: body.preserveMessage === true,
      });
      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      return res.json(result);
    },
  );

  app.post('/api/account/pause-all-apis', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    const result = await pauseAllUserApis(authUser);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json(result);
  });

  app.post('/api/account/unfreeze-all-apis', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    const result = await unfreezeAllUserApis(authUser);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json(result);
  });

  app.post('/api/account/clear-browser-data', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const clearHeaders = [
      ...buildClearQuotaCookiesHeaders(req.headers),
      buildClearTurnstileCookieHeader(req.headers),
    ];
    for (const cookieHeader of clearHeaders) {
      res.append('Set-Cookie', cookieHeader);
    }
    return res.json({ ok: true });
  });

  app.post('/api/account/delete', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    const result = await permanentlyDeleteUserAccount(
      authUser,
      req.headers,
      req.socket?.remoteAddress,
    );
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    const clearHeaders = [
      ...buildClearQuotaCookiesHeaders(req.headers),
      buildClearTurnstileCookieHeader(req.headers),
    ];
    for (const cookieHeader of clearHeaders) {
      res.append('Set-Cookie', cookieHeader);
    }
    return res.json(result);
  });

  app.get('/api/billing/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.json(getCreemClientConfig());
  });

  app.get('/api/billing/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'Inicia sesión para consultar tu suscripción.' });
    }
    const syncedUser = await reconcileCreemSubscriptionIfNeeded(authUser);
    return res.json(
      buildBillingStatusResponse(syncedUser.email, syncedUser.appMetadata),
    );
  });

  app.post('/api/billing/checkout-intent', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'Inicia sesión para contratar un plan.' });
    }
    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const selectedPlanId = body.planCardId ?? body.planId;
    if (!isPaidPlanCardId(selectedPlanId)) {
      return res.status(400).json({ error: 'Plan seleccionado inválido.' });
    }
    const result = await createCreemCheckoutSession(authUser, req.headers, {
      planCardId: selectedPlanId,
      autoRenew: body.autoRenew !== false,
      returnUrl: typeof body.returnUrl === 'string' ? body.returnUrl : undefined,
    });
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json(result);
  });

  app.post('/api/billing/sync', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'Inicia sesión para verificar tu pago.' });
    }
    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const result = await syncCreemCheckoutForUser(authUser, {
      checkoutId: typeof body.checkoutId === 'string' ? body.checkoutId : undefined,
      subscriptionId:
        typeof body.subscriptionId === 'string' ? body.subscriptionId : undefined,
    });
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json(result);
  });

  app.post('/api/billing/portal-session', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'Inicia sesión para abrir el portal de facturación.' });
    }
    const result = await createCreemPortalSessionForUser(authUser);
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json(result);
  });

  app.post('/api/billing/preview-change', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'Inicia sesión para consultar el cambio de plan.' });
    }
    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const selectedPlanId = body.planCardId ?? body.planId;
    if (!isPaidPlanCardId(selectedPlanId)) {
      return res.status(400).json({ error: 'Plan seleccionado inválido.' });
    }
    const result = await previewCreemPlanChangeForUser(authUser, {
      planCardId: selectedPlanId,
    });
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json(result);
  });

  app.post('/api/billing/change-plan', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'Inicia sesión para cambiar tu plan.' });
    }
    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const selectedPlanId = body.planCardId ?? body.planId;
    if (!isPaidPlanCardId(selectedPlanId)) {
      return res.status(400).json({ error: 'Plan seleccionado inválido.' });
    }
    const result = await changeCreemPlanForUser(authUser, {
      planCardId: selectedPlanId,
    });
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json(result);
  });

  app.post('/api/billing/cancel-subscription', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'Inicia sesión para cancelar tu suscripción.' });
    }
    const result = await cancelCreemSubscriptionForUser(authUser);
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json(result);
  });

  app.post('/api/billing/resume-subscription', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authUser = await verifySupabaseBearerUser(req.headers);
    if (!authUser) {
      return res.status(401).json({ error: 'Inicia sesión para reanudar tu suscripción.' });
    }
    const result = await resumeCreemSubscriptionForUser(authUser);
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json(result);
  });

  app.post(
    ['/api/creem/webhook', '/creem/webhook'],
    express.raw({ type: '*/*', limit: '512kb' }),
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body
        : typeof req.body === 'string'
          ? Buffer.from(req.body, 'utf8')
          : Buffer.alloc(0);
      const result = await handleCreemWebhookEvent({
        rawBody,
        signatureHeader: req.headers['creem-signature'],
      });
      if (!result.ok) {
        return res.status(result.status).json({ ok: false, error: result.error });
      }
      return res.json({
        ok: true,
        ...(result.ignored ? { ignored: true } : {}),
      });
    },
  );

  app.get(['/auth/callback', '/auth/callback/'], (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    return res.send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <meta name="referrer" content="no-referrer" />
    <title>Connecting with BotVex API…</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any" />
    <link rel="icon" href="/favicon-48x48.png" type="image/png" sizes="48x48" />
    <link rel="shortcut icon" href="/favicon.ico" />
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        font-family: system-ui, -apple-system, sans-serif;
        background: #f8fafc;
        color: #0f172a;
        padding: 24px;
        text-align: center;
      }
      .card {
        max-width: 360px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        padding: 24px;
        box-shadow: 0 12px 32px -12px rgba(15, 23, 42, 0.14);
      }
      p { margin: 8px 0 0; font-size: 13px; color: #64748b; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div class="card">
      <strong>Authentication complete</strong>
      <p id="status">Returning to BotVex API…</p>
    </div>
    <script>
      (function () {
        var safeSearch =
          window.location.search && window.location.search.charAt(0) === '?'
            ? window.location.search
            : '';
        var safeHash =
          window.location.hash && window.location.hash.charAt(0) === '#'
            ? window.location.hash
            : '';
        var payload = {
          type: 'SEARCHLINK_OAUTH_RESULT',
          hash: safeHash,
          search: safeSearch,
        };
        try {
          if (typeof BroadcastChannel !== 'undefined') {
            var ch = new BroadcastChannel('searchlink-oauth');
            ch.postMessage(payload);
            ch.close();
          }
        } catch (e) {}
        if (window.opener && window.opener !== window) {
          try {
            window.opener.postMessage(payload, window.location.origin);
          } catch (e) {}
          window.close();
          setTimeout(function () {
            document.getElementById('status').textContent =
              'You can close this window and return to BotVex API.';
          }, 400);
        } else {
          window.location.replace('/' + safeSearch + safeHash);
        }
      })();
    </script>
  </body>
</html>`);
  });

  app.use(
    '/api',
    (
      err: { status?: number; statusCode?: number; type?: string; message?: string },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      const status =
        typeof err?.status === 'number'
          ? err.status
          : typeof err?.statusCode === 'number'
            ? err.statusCode
            : 400;
      const message =
        err?.type === 'entity.too.large'
          ? 'La imagen o solicitud supera el tamaño máximo permitido.'
          : err?.type === 'entity.parse.failed'
            ? 'El formato JSON de la solicitud no es válido.'
            : 'Error procesando la solicitud.';
      return res.status(status).json({ error: message });
    },
  );

  const resolveSeoOrigin = (req: express.Request): string => {
    const rawForwardedHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : '';
    const rawHost =
      typeof req.headers.host === 'string'
        ? req.headers.host.split(',')[0].trim()
        : '';
    const hostCandidate = rawForwardedHost || rawHost;
    if (hostCandidate && /^[a-z0-9.-]+(?::\d{1,5})?$/i.test(hostCandidate)) {
      const hostOnly = hostCandidate.split(':')[0].toLowerCase();
      if (hostOnly === 'localhost' || hostOnly === '127.0.0.1') {
        return `http://${hostCandidate}`;
      }
      if (hostOnly === 'botvexapi.com' || hostOnly === 'www.botvexapi.com') {
        return 'https://www.botvexapi.com';
      }
    }
    const trusted = getRequestOrigin(req.headers);
    if (trusted) {
      const lower = trusted.toLowerCase();
      if (lower === 'https://botvexapi.com' || lower === 'http://botvexapi.com') {
        return 'https://www.botvexapi.com';
      }
      return trusted;
    }
    return 'https://www.botvexapi.com';
  };

  // Canonicalize apex domain document visits to https://www.botvexapi.com (301)
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return next();
    }
    const reqPath = req.path || '/';
    if (reqPath.startsWith('/api/') || reqPath === '/api' || reqPath.startsWith('/auth/')) {
      return next();
    }
    const rawHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : typeof req.headers.host === 'string'
          ? req.headers.host.split(',')[0].trim()
          : '';
    if (rawHost.split(':')[0].toLowerCase() === 'botvexapi.com') {
      return res.redirect(301, `https://www.botvexapi.com${req.originalUrl || '/'}`);
    }
    return next();
  });

  const shouldInjectSpaSeoHtml = (req: express.Request): boolean => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return false;
    }
    const reqPath = req.path || '/';
    if (
      reqPath === '/api' ||
      (reqPath.startsWith('/api/') &&
        !(reqPath.startsWith('/api/v1/services/') && isBrowserDocumentNavigation(req)))
    ) {
      return false;
    }
    if (
      reqPath.startsWith('/auth/callback') ||
      reqPath.startsWith('/@') ||
      reqPath.startsWith('/src/') ||
      reqPath.startsWith('/node_modules/') ||
      reqPath.startsWith('/assets/') ||
      reqPath.startsWith('/og/') ||
      reqPath === '/sitemap.xml' ||
      reqPath === '/robots.txt' ||
      reqPath === '/site.webmanifest' ||
      reqPath === '/llms.txt' ||
      reqPath.startsWith('/.well-known/')
    ) {
      return false;
    }
    const baseName = path.posix.basename(reqPath);
    if (baseName && /\.[a-z0-9]{1,8}$/i.test(baseName)) {
      return false;
    }
    const acceptHeader =
      typeof req.headers.accept === 'string' ? req.headers.accept.toLowerCase() : '';
    if (
      acceptHeader &&
      !acceptHeader.includes('text/html') &&
      !acceptHeader.includes('*/*')
    ) {
      return false;
    }
    return true;
  };

  // Return clean JSON (never HTML stack traces) for body-parser / unexpected errors on /api/*
  app.use(
    (
      err: { status?: number; statusCode?: number; type?: string; message?: string },
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (!req.path.startsWith('/api')) {
        return next(err);
      }
      if (res.headersSent) {
        return next(err);
      }
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (err?.type === 'entity.too.large' || err?.status === 413) {
        return res.status(413).json({
          ok: false,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'El archivo o solicitud supera el tamaño máximo permitido.',
        });
      }
      if (err?.type === 'entity.parse.failed' || err?.status === 400) {
        return res.status(400).json({
          ok: false,
          code: 'INVALID_JSON',
          error: 'El cuerpo JSON no es válido.',
        });
      }
      const status =
        typeof err?.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 600
          ? err.statusCode
          : typeof err?.status === 'number' && err.status >= 400 && err.status < 600
            ? err.status
            : 500;
      return res.status(status).json({
        ok: false,
        error:
          status >= 500
            ? 'Error interno del servidor.'
            : 'No se pudo procesar la solicitud.',
      });
    },
  );

  let viteServerInstance: import('vite').ViteDevServer | null = null;
  let viteServerPromise: Promise<import('vite').ViteDevServer> | null = null;

  if (process.env.NODE_ENV !== 'production') {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const getViteServer = () => {
      if (!viteServerPromise) {
        viteServerPromise = import('vite').then(
          async ({ createServer: createViteServer }) => {
            const vite = await createViteServer({
              server: {
                middlewareMode: true,
                allowedHosts: true,
                ...(disableHmr ? { hmr: false, ws: false } : {}),
              },
              appType: 'spa',
            });
            viteServerInstance = vite;
            return vite;
          },
        );
      }
      return viteServerPromise;
    };

    // Start Vite warm-up concurrently so httpServer binds PORT immediately
    void getViteServer().catch((err) => {
      console.error('[Vite] Failed to initialize dev middleware:', err);
    });

    app.use(async (req, res, next) => {
      if (!shouldInjectSpaSeoHtml(req)) {
        return next();
      }
      try {
        const vite = await getViteServer();
        const templatePath = path.join(rootDir, 'index.html');
        const rawTemplate = await fs.promises.readFile(templatePath, 'utf-8');
        const transformedHtml = await vite.transformIndexHtml(
          req.originalUrl,
          rawTemplate,
        );
        const seoMeta = resolveRouteSeoMeta(req.path);
        const finalHtml = injectRouteSeoMeta(
          transformedHtml,
          req.path,
          resolveSeoOrigin(req),
        );
        res.status(200);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('X-Robots-Tag', seoMeta.robots);
        if (req.method === 'HEAD') {
          return res.end();
        }
        return res.send(finalHtml);
      } catch (err) {
        if (err instanceof Error && viteServerInstance) {
          viteServerInstance.ssrFixStacktrace(err);
        }
        return next(err);
      }
    });

    app.use(['/server-files', '/lambda', '/vercel-compress', '/vercel-audio'], (_req, res) => {
      return res.status(404).end();
    });

    app.use(async (req, res, next) => {
      try {
        const vite = await getViteServer();
        return vite.middlewares(req, res, next);
      } catch (err) {
        return next(err);
      }
    });
  } else {
    const distDir = path.join(rootDir, 'dist');
    const distIndex = path.join(distDir, 'index.html');
    if (fs.existsSync(distIndex)) {
      const distIndexHtml = fs.readFileSync(distIndex, 'utf-8');
      app.use((req, res, next) => {
        if (!shouldInjectSpaSeoHtml(req)) {
          return next();
        }
        const seoMeta = resolveRouteSeoMeta(req.path);
        const finalHtml = injectRouteSeoMeta(
          distIndexHtml,
          req.path,
          resolveSeoOrigin(req),
        );
        res.status(200);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('X-Robots-Tag', seoMeta.robots);
        if (req.method === 'HEAD') {
          return res.end();
        }
        return res.send(finalHtml);
      });
      app.use(
        express.static(distDir, {
          index: false,
          maxAge: '1y',
          immutable: true,
          setHeaders: (res, filePath) => {
            if (!filePath.includes(`${path.sep}assets${path.sep}`)) {
              res.setHeader('Cache-Control', 'public, max-age=3600');
            }
          },
        }),
      );
      app.get('*', (req, res) => {
        const seoMeta = resolveRouteSeoMeta(req.path);
        const finalHtml = injectRouteSeoMeta(
          distIndexHtml,
          req.path,
          resolveSeoOrigin(req),
        );
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('X-Robots-Tag', seoMeta.robots);
        return res.send(finalHtml);
      });
    } else {
      app.get('/', (_req, res) => {
        res.json({
          ok: true,
          service: 'botvex-api',
          health: '/api/health',
        });
      });
    }
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`BotVex API server running on http://localhost:${PORT}`);
    if (process.env.NODE_ENV === 'production') {
      const secretStatus = getSecuritySecretConfigStatus();
      if (!secretStatus.hasDedicatedQuotaSecret || !secretStatus.hasDedicatedUploadProofSecret) {
        console.warn(
          '[Security] Set dedicated QUOTA_SIGNING_SECRET and R2_UPLOAD_PROOF_SECRET in production environment variables.',
        );
      }
      const corsStatus = getCorsSecurityConfigStatus();
      if (!corsStatus.hasExplicitOrigins) {
        console.warn(
          '[Security] Set ALLOWED_ORIGINS or APP_URL in production environment variables for cross-origin API access.',
        );
      }
    }
    void resumePendingMappingJobsOnStartup();
  });

  const memoryPruneInterval = setInterval(() => {
    pruneExtractorCaches();
    pruneSupabaseServerCaches();
    prunePlanLimitsMemoryCaches();
    pruneNotificationCaches();
    pruneFinishedMappingJobsInMemory();
    pruneRouteRateLimiters();
  }, 10 * 60_000);
  if (typeof memoryPruneInterval.unref === 'function') {
    memoryPruneInterval.unref();
  }

  let shutdownStarted = false;
  const handleShutdown = (signal: string) => {
    if (shutdownStarted) return;
    shutdownStarted = true;
    console.log(`BotVex API server received ${signal}; saving active queue state...`);
    clearInterval(memoryPruneInterval);

    const forceExitTimer = setTimeout(() => {
      process.exit(0);
    }, 8_000);
    if (typeof forceExitTimer.unref === 'function') {
      forceExitTimer.unref();
    }

    httpServer.close(() => {
      // Closed cleanly
    });

    void Promise.allSettled([
      flushAndPauseMappingJobsForShutdown(5_000),
      viteServerInstance ? viteServerInstance.close() : Promise.resolve(),
    ]).finally(() => {
      process.exit(0);
    });
  };

  process.once('SIGTERM', () => handleShutdown('SIGTERM'));
  process.once('SIGINT', () => handleShutdown('SIGINT'));
}

startServer();
