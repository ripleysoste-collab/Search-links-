import crypto from 'node:crypto';

const KNOWN_WEAK_QUOTA_SECRETS = new Set([
  'searchlink_quota_guard_secret_v1',
  'searchlink_ia_daily_secret_v1',
]);

let ephemeralQuotaSigningKey: Buffer | null = null;
let ephemeralUploadProofSigningKey: Buffer | null = null;
let cachedQuotaInputSignature = '';
let cachedQuotaDerivedKey: Buffer | null = null;
let cachedUploadProofInputSignature = '';
let cachedUploadProofDerivedKey: Buffer | null = null;

function cleanSecretEnv(value: string | undefined, varName?: string): string {
  let cleaned = (value || '').trim().replace(/^["']|["']$/g, '').trim();
  if (varName && cleaned) {
    cleaned = cleaned
      .replace(new RegExp(`^${varName}\\s*=\\s*`, 'i'), '')
      .trim();
  }
  return cleaned;
}

function isPlaceholderSecret(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (/^(TU_|YOUR_|CHANGE_ME|REPLACE_|EXAMPLE_)/i.test(trimmed)) return true;
  if (KNOWN_WEAK_QUOTA_SECRETS.has(trimmed.toLowerCase())) return true;
  return false;
}

function collectKnownPublicKeys(): Set<string> {
  const publicKeys = new Set<string>();
  const candidates = [
    cleanSecretEnv(process.env.SUPABASE_PUBLISHABLE_KEY, 'SUPABASE_PUBLISHABLE_KEY'),
    cleanSecretEnv(process.env.VITE_SUPABASE_PUBLISHABLE_KEY, 'VITE_SUPABASE_PUBLISHABLE_KEY'),
    cleanSecretEnv(process.env.SUPABASE_ANON_KEY, 'SUPABASE_ANON_KEY'),
  ];
  for (const candidate of candidates) {
    if (candidate) {
      publicKeys.add(candidate.toLowerCase());
    }
  }
  return publicKeys;
}

function isUsablePrivateSecret(value: string, minLength = 16): boolean {
  if (!value || isPlaceholderSecret(value)) return false;
  if (value.length < minLength) return false;
  const lower = value.toLowerCase();
  if (lower.startsWith('sb_publishable_')) return false;
  if (collectKnownPublicKeys().has(lower)) return false;
  return true;
}

function readDedicatedQuotaSecret(): string {
  const candidate = cleanSecretEnv(
    process.env.QUOTA_SIGNING_SECRET,
    'QUOTA_SIGNING_SECRET',
  );
  return isUsablePrivateSecret(candidate) ? candidate : '';
}

function readDedicatedUploadProofSecret(): string {
  const candidate = cleanSecretEnv(
    process.env.R2_UPLOAD_PROOF_SECRET,
    'R2_UPLOAD_PROOF_SECRET',
  );
  return isUsablePrivateSecret(candidate) ? candidate : '';
}

function readPrivateServerFallbackSecret(): string {
  const serviceRole = cleanSecretEnv(
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    'SUPABASE_SERVICE_ROLE_KEY',
  );
  if (isUsablePrivateSecret(serviceRole, 20)) {
    return `srv:${serviceRole}`;
  }

  const r2Secret = cleanSecretEnv(
    process.env.R2_SECRET_ACCESS_KEY,
    'R2_SECRET_ACCESS_KEY',
  );
  if (isUsablePrivateSecret(r2Secret, 20)) {
    return `r2:${r2Secret}`;
  }

  return '';
}

export function getQuotaSigningSecret(): Buffer {
  const dedicated = readDedicatedQuotaSecret();
  if (dedicated) {
    const sig = `dedicated:${dedicated}`;
    if (cachedQuotaDerivedKey && cachedQuotaInputSignature === sig) {
      return cachedQuotaDerivedKey;
    }
    cachedQuotaInputSignature = sig;
    cachedQuotaDerivedKey = crypto
      .createHash('sha256')
      .update(`searchlink:quota-hmac:v2:${dedicated}`, 'utf8')
      .digest();
    return cachedQuotaDerivedKey;
  }

  const privateFallback = readPrivateServerFallbackSecret();
  if (privateFallback) {
    const sig = `fallback:${privateFallback}`;
    if (cachedQuotaDerivedKey && cachedQuotaInputSignature === sig) {
      return cachedQuotaDerivedKey;
    }
    cachedQuotaInputSignature = sig;
    cachedQuotaDerivedKey = crypto
      .createHmac('sha256', privateFallback)
      .update('searchlink:quota-hmac:v2', 'utf8')
      .digest();
    return cachedQuotaDerivedKey;
  }

  if (!ephemeralQuotaSigningKey) {
    ephemeralQuotaSigningKey = crypto.randomBytes(32);
  }
  return ephemeralQuotaSigningKey;
}

export function getR2UploadProofSigningSecret(): Buffer {
  const dedicated = readDedicatedUploadProofSecret();
  if (dedicated) {
    const sig = `dedicated:${dedicated}`;
    if (cachedUploadProofDerivedKey && cachedUploadProofInputSignature === sig) {
      return cachedUploadProofDerivedKey;
    }
    cachedUploadProofInputSignature = sig;
    cachedUploadProofDerivedKey = crypto
      .createHash('sha256')
      .update(`searchlink:r2-upload-proof:v2:${dedicated}`, 'utf8')
      .digest();
    return cachedUploadProofDerivedKey;
  }

  const serviceRole = cleanSecretEnv(
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    'SUPABASE_SERVICE_ROLE_KEY',
  );
  if (isUsablePrivateSecret(serviceRole, 20)) {
    const sig = `srv:${serviceRole}`;
    if (cachedUploadProofDerivedKey && cachedUploadProofInputSignature === sig) {
      return cachedUploadProofDerivedKey;
    }
    cachedUploadProofInputSignature = sig;
    cachedUploadProofDerivedKey = crypto
      .createHmac('sha256', serviceRole)
      .update('searchlink:r2-upload-proof:v2', 'utf8')
      .digest();
    return cachedUploadProofDerivedKey;
  }

  if (!ephemeralUploadProofSigningKey) {
    ephemeralUploadProofSigningKey = crypto.randomBytes(32);
  }
  return ephemeralUploadProofSigningKey;
}

export function getSecuritySecretConfigStatus(): {
  hasDedicatedQuotaSecret: boolean;
  hasDedicatedUploadProofSecret: boolean;
  usingEphemeralQuotaFallback: boolean;
  usingEphemeralUploadProofFallback: boolean;
} {
  const hasDedicatedQuotaSecret = Boolean(readDedicatedQuotaSecret());
  const hasDedicatedUploadProofSecret = Boolean(readDedicatedUploadProofSecret());
  const hasPrivateFallback = Boolean(readPrivateServerFallbackSecret());
  const hasServiceRole = isUsablePrivateSecret(
    cleanSecretEnv(
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      'SUPABASE_SERVICE_ROLE_KEY',
    ),
    20,
  );

  return {
    hasDedicatedQuotaSecret,
    hasDedicatedUploadProofSecret,
    usingEphemeralQuotaFallback: !hasDedicatedQuotaSecret && !hasPrivateFallback,
    usingEphemeralUploadProofFallback:
      !hasDedicatedUploadProofSecret && !hasServiceRole,
  };
}
