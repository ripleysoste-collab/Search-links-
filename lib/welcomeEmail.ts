import {
  isEligibleForWelcomeEmail,
  isResendConfigured,
  resolveSafeBrandBaseUrl,
  sendWelcomeEmail,
} from './resendEmail.ts';
import { getSupabaseAdminClient } from './supabaseServer.ts';

export type WelcomeEmailOutcomeStatus =
  | 'sent'
  | 'already_sent'
  | 'not_new_user'
  | 'in_progress'
  | 'admin_unconfigured'
  | 'resend_unconfigured'
  | 'send_failed';

export interface WelcomeEmailOutcome {
  ok: true;
  sent: boolean;
  status: WelcomeEmailOutcomeStatus;
  emailId?: string;
  error?: string;
}

const welcomeEmailInFlight = new Set<string>();

function extractDisplayName(userMetadata: unknown): string | null {
  if (!userMetadata || typeof userMetadata !== 'object') return null;
  const meta = userMetadata as Record<string, unknown>;
  const candidates = [meta.full_name, meta.name, meta.display_name];
  for (const val of candidates) {
    if (typeof val === 'string' && val.trim()) {
      return val.trim().slice(0, 60);
    }
  }
  return null;
}

/**
 * Sends a one-time English welcome email to newly registered users (<= 24h old).
 * Uses server-managed Supabase app_metadata.welcome_email_sent_at for strict idempotency.
 */
export async function triggerWelcomeEmailForNewUser(input: {
  userId: string;
  fallbackEmail: string;
}): Promise<WelcomeEmailOutcome> {
  const userId = input.userId.trim();
  if (!userId) {
    return { ok: true, sent: false, status: 'not_new_user' };
  }

  if (welcomeEmailInFlight.has(userId)) {
    return { ok: true, sent: false, status: 'in_progress' };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { ok: true, sent: false, status: 'admin_unconfigured' };
  }

  if (!isResendConfigured()) {
    return { ok: true, sent: false, status: 'resend_unconfigured' };
  }

  welcomeEmailInFlight.add(userId);
  try {
    const { data, error } = await admin.auth.admin.getUserById(userId);
    if (error || !data?.user) {
      return {
        ok: true,
        sent: false,
        status: 'send_failed',
        error: 'No se pudo verificar la cuenta.',
      };
    }

    const user = data.user;
    const appMeta =
      user.app_metadata && typeof user.app_metadata === 'object'
        ? (user.app_metadata as Record<string, unknown>)
        : {};

    if (
      typeof appMeta.welcome_email_sent_at === 'string' &&
      appMeta.welcome_email_sent_at.trim()
    ) {
      return { ok: true, sent: false, status: 'already_sent' };
    }

    if (!isEligibleForWelcomeEmail(user.created_at, Date.now())) {
      return { ok: true, sent: false, status: 'not_new_user' };
    }

    const toEmail = (user.email || input.fallbackEmail || '').trim().toLowerCase();
    if (!toEmail || !toEmail.includes('@')) {
      return { ok: true, sent: false, status: 'not_new_user' };
    }

    const displayName = extractDisplayName(user.user_metadata);
    const result = await sendWelcomeEmail({
      toEmail,
      displayName,
      baseUrl: resolveSafeBrandBaseUrl(),
    });

    if (!result.sent) {
      return {
        ok: true,
        sent: false,
        status: 'send_failed',
        error: result.error,
      };
    }

    const sentAtIso = new Date().toISOString();
    await admin.auth.admin.updateUserById(userId, {
      app_metadata: {
        ...appMeta,
        welcome_email_sent_at: sentAtIso,
      },
    });

    return {
      ok: true,
      sent: true,
      status: 'sent',
      emailId: result.emailId,
    };
  } catch {
    return {
      ok: true,
      sent: false,
      status: 'send_failed',
      error: 'Error al enviar el correo de bienvenida.',
    };
  } finally {
    welcomeEmailInFlight.delete(userId);
  }
}
