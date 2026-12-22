import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import type { ModerationReasonDefinition } from './moderationReasons.ts';

const RESEND_API_ENDPOINT = 'https://api.resend.com/emails';
const DEFAULT_FROM_EMAIL = 'Search Link Corp <no-reply@botvexapi.com>';
const APPEALS_EMAIL = 'appeals@botvexapi.com';
const BRAND_LOGO_URL = 'https://www.botvexapi.com/favicon-512x512.png';
const WEBHOOK_TOLERANCE_SECONDS = 5 * 60;

function cleanEnv(value: string | undefined): string {
  return (value || '').trim().replace(/^['"]|['"]$/g, '');
}

export function getResendApiKey(): string {
  return cleanEnv(process.env.RESEND_API_KEY);
}

export function getResendWebhookSecret(): string {
  return cleanEnv(process.env.RESEND_WEBHOOK_SECRET);
}

export function getResendFromEmail(): string {
  return cleanEnv(process.env.RESEND_FROM_EMAIL) || DEFAULT_FROM_EMAIL;
}

export function isResendConfigured(): boolean {
  return getResendApiKey().length > 0;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatUtcDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  try {
    return (
      new Intl.DateTimeFormat('en-US', {
        dateStyle: 'long',
        timeStyle: 'short',
        timeZone: 'UTC',
      }).format(parsed) + ' UTC'
    );
  } catch {
    return parsed.toISOString();
  }
}

export interface SendModerationEmailInput {
  toEmail: string;
  kind: 'review' | 'restored' | 'block';
  occurredAtIso: string;
  reason?: ModerationReasonDefinition | null;
  afterReview?: boolean;
}

export interface SendModerationEmailResult {
  sent: boolean;
  emailId?: string;
  error?: string;
}

function wrapEmailShell(subject: string, innerHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <tr>
            <td align="center" style="padding:36px 32px 20px 32px;">
              <img src="${BRAND_LOGO_URL}" alt="BotVex API" width="44" height="44" style="display:block;border:0;border-radius:10px;" />
              <p style="margin:12px 0 0 0;font-size:13px;font-weight:600;letter-spacing:0.01em;color:#475569;">
                Search Link Corp &middot; BotVex API
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 36px 32px;">
              ${innerHtml}
              <hr style="border:0;border-top:1px solid #f1f5f9;margin:20px 0;" />
              <p style="margin:0;font-size:12.5px;line-height:1.5;color:#94a3b8;text-align:center;">
                Sent on behalf of Search Link Corp &middot; Parent company of BotVex API
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildReviewEmail(input: SendModerationEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const safeEmail = escapeHtml(input.toEmail);
  const formattedDate = formatUtcDateTime(input.occurredAtIso);
  const safeDate = escapeHtml(formattedDate);
  const titleEn = input.reason?.titleEn || 'Policy Compliance Review';
  const explanationEn =
    input.reason?.explanationEn ||
    'Your account has been placed under temporary review by our compliance team to verify adherence to our Terms and Conditions and Content Policies.';
  const safeTitle = escapeHtml(titleEn);
  const safeExplanation = escapeHtml(explanationEn);
  const appealHref = `mailto:${APPEALS_EMAIL}?subject=${encodeURIComponent(
    `Appeal - Account Review (${input.toEmail})`,
  )}`;

  const subject = 'Important Notice: Your BotVex API Account Is Under Review';

  const text = [
    'Search Link Corp — BotVex API',
    '',
    'IMPORTANT NOTICE: ACCOUNT UNDER REVIEW',
    '',
    `Account: ${input.toEmail}`,
    `Review started: ${formattedDate}`,
    '',
    'This message is issued by Search Link Corp, parent company of BotVex API. We are writing to formally notify you that your BotVex API account has been placed under temporary review and all access to platform interfaces, tools, and services is currently suspended while our compliance team examines your case.',
    '',
    `POLICY REASON: ${titleEn}`,
    explanationEn,
    '',
    'HOW TO SUBMIT AN APPEAL',
    `If you believe this review was initiated in error or wish to provide supporting documentation, licenses, or context, you may submit a formal appeal exclusively by emailing ${APPEALS_EMAIL} from this account address or via your email provider. Please include your registered email address and any relevant verification evidence in your message.`,
    '',
    'RESPONSE TIMEFRAME',
    'All appeals are reviewed manually by the Search Link Corp Trust & Safety team. We do not commit to a fixed or limited response deadline: depending on case complexity and review volume, a response may take one day, several days, or longer. Submitting duplicate appeals will not accelerate the process.',
    '',
    'Sincerely,',
    'Search Link Corp — Trust & Safety',
  ].join('\n');

  const innerHtml = `
    <h1 style="margin:0 0 18px 0;font-size:21px;line-height:1.3;font-weight:700;letter-spacing:-0.02em;color:#020617;text-align:center;">
      Your account is under review
    </h1>
    <p style="margin:0 0 16px 0;font-size:14.5px;line-height:1.65;color:#334155;">
      This notification is issued by <strong style="color:#0f172a;">Search Link Corp</strong>, parent company of BotVex API. We are writing to formally inform you that your account (<strong style="color:#0f172a;">${safeEmail}</strong>) has been placed under temporary review, and access to the platform and all associated services is currently suspended while our team evaluates your case.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
      <tr>
        <td style="padding:16px 18px;">
          <p style="margin:0 0 6px 0;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;">
            Review started
          </p>
          <p style="margin:0 0 14px 0;font-size:14px;font-weight:600;color:#0f172a;">
            ${safeDate}
          </p>
          <p style="margin:0 0 6px 0;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;">
            Policy reason
          </p>
          <p style="margin:0 0 6px 0;font-size:14px;font-weight:600;color:#0f172a;">
            ${safeTitle}
          </p>
          <p style="margin:0;font-size:13.5px;line-height:1.6;color:#475569;">
            ${safeExplanation}
          </p>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 12px 0;font-size:14.5px;line-height:1.65;color:#334155;">
      Because your account is currently restricted, platform pages are unavailable during this process. If you wish to submit an appeal, provide ownership documentation, or share relevant clarification, please write exclusively to <a href="${appealHref}" style="color:#2563eb;font-weight:600;text-decoration:none;">${APPEALS_EMAIL}</a> directly from your email provider or using the button below.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0;">
      <tr>
        <td align="center">
          <a href="${appealHref}" style="display:inline-block;padding:11px 28px;background-color:#2563eb;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;border-radius:999px;">
            Submit an appeal
          </a>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 6px 0;font-size:13.5px;line-height:1.6;color:#475569;">
      <strong style="color:#0f172a;">Review timeframe:</strong> Appeals are handled manually by our Trust &amp; Safety team on an indefinite timeframe. There is no fixed or limited response window—depending on case complexity and review volume, a response may take one day, several days, or longer. Please refrain from sending duplicate requests while your case is evaluated.
    </p>`;

  return { subject, html: wrapEmailShell(subject, innerHtml), text };
}

function buildRestoredEmail(input: SendModerationEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const safeEmail = escapeHtml(input.toEmail);
  const formattedDate = formatUtcDateTime(input.occurredAtIso);
  const safeDate = escapeHtml(formattedDate);

  const subject = 'Review Complete: Your BotVex API Account Has Been Restored';

  const text = [
    'Search Link Corp — BotVex API',
    '',
    'REVIEW COMPLETE: ACCOUNT RESTORED',
    '',
    `Account: ${input.toEmail}`,
    `Completed on: ${formattedDate}`,
    '',
    'This official notice is issued by Search Link Corp, parent company of BotVex API. We are pleased to inform you that the review of your account has been completed and your full access to the platform and all services has been restored.',
    '',
    'You may sign in again at any time to continue managing your organization, catalogs, and BotVex API endpoints normally. Please continue ensuring all submitted URLs, images, and metadata comply with our Terms and Conditions and Content Policies.',
    '',
    'Thank you for your patience during this review.',
    '',
    'Sincerely,',
    'Search Link Corp — Trust & Safety',
  ].join('\n');

  const innerHtml = `
    <h1 style="margin:0 0 18px 0;font-size:21px;line-height:1.3;font-weight:700;letter-spacing:-0.02em;color:#020617;text-align:center;">
      Your account has been restored
    </h1>
    <p style="margin:0 0 16px 0;font-size:14.5px;line-height:1.65;color:#334155;">
      This notification is issued by <strong style="color:#0f172a;">Search Link Corp</strong>, parent company of BotVex API. Following completion of our review, we are pleased to confirm that your account (<strong style="color:#0f172a;">${safeEmail}</strong>) has been reinstated and full access to the platform has been restored.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
      <tr>
        <td style="padding:16px 18px;">
          <p style="margin:0 0 6px 0;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;">
            Review completed
          </p>
          <p style="margin:0 0 12px 0;font-size:14px;font-weight:600;color:#0f172a;">
            ${safeDate}
          </p>
          <p style="margin:0 0 6px 0;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;">
            Account status
          </p>
          <p style="margin:0;font-size:14px;font-weight:600;color:#15803d;">
            Active &amp; Restored
          </p>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 14px 0;font-size:14.5px;line-height:1.65;color:#334155;">
      You may sign in again at any time to resume normal use of your organization, catalogs, and BotVex API endpoints. As a reminder, please ensure that all future submissions and integrations remain in full compliance with our Terms and Conditions and Content Policies.
    </p>
    <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">
      Thank you for your patience and cooperation throughout the review process.
    </p>`;

  return { subject, html: wrapEmailShell(subject, innerHtml), text };
}

function buildBlockEmail(input: SendModerationEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const safeEmail = escapeHtml(input.toEmail);
  const formattedDate = formatUtcDateTime(input.occurredAtIso);
  const safeDate = escapeHtml(formattedDate);
  const titleEn = input.reason?.titleEn || 'Severe Policy Violation';
  const explanationEn =
    input.reason?.explanationEn ||
    'Following a confirmed severe breach of our Content Policies and Terms and Conditions, your account has been permanently terminated.';
  const safeTitle = escapeHtml(titleEn);
  const safeExplanation = escapeHtml(explanationEn);

  const subject = input.afterReview
    ? 'Review Decision: Permanent Account Termination — Search Link Corp'
    : 'Notice of Permanent Account Termination — Search Link Corp';

  const introText = input.afterReview
    ? 'This official notice is issued by Search Link Corp, parent company of BotVex API. Our review of your account has been completed. Based on our findings, we have determined that a confirmed policy violation occurred, and your account and associated email address have been permanently blocked from all Search Link Corp and BotVex API services.'
    : 'This official notice is issued by Search Link Corp, parent company of BotVex API. Following a confirmed policy enforcement decision, your account and associated email address have been permanently blocked from accessing all Search Link Corp and BotVex API services.';

  const introHtml = input.afterReview
    ? `This formal notice is issued by <strong style="color:#0f172a;">Search Link Corp</strong>, parent company of BotVex API. Our review of your account (<strong style="color:#0f172a;">${safeEmail}</strong>) has concluded. Based on our findings, a confirmed policy violation has been established, and your account and email address have been permanently blocked from all services operated by Search Link Corp.`
    : `This formal notice is issued by <strong style="color:#0f172a;">Search Link Corp</strong>, parent company of BotVex API. Following a confirmed enforcement action, your account (<strong style="color:#0f172a;">${safeEmail}</strong>) and associated email address have been permanently blocked from all services operated by Search Link Corp.`;

  const text = [
    'Search Link Corp — BotVex API',
    '',
    input.afterReview
      ? 'FINAL REVIEW DECISION: PERMANENT ACCOUNT TERMINATION'
      : 'PERMANENT ACCOUNT TERMINATION NOTICE',
    '',
    `Account: ${input.toEmail}`,
    `Blocked on: ${formattedDate}`,
    '',
    introText,
    '',
    `CONFIRMED VIOLATION: ${titleEn}`,
    explanationEn,
    '',
    'PERMANENT DATA REMOVAL',
    'In accordance with our enforcement policies, all services, API keys, catalog entries, database records, and media assets stored in Cloudflare R2 under this account have been permanently deleted and cannot be recovered.',
    '',
    'NO APPEALS PERMITTED',
    'This decision is final and irreversible. No appeals are accepted for permanently blocked accounts, and this email address is no longer eligible for reactivation or new account registration.',
    '',
    'Search Link Corp — Trust & Safety',
  ].join('\n');

  const innerHtml = `
    <h1 style="margin:0 0 18px 0;font-size:21px;line-height:1.3;font-weight:700;letter-spacing:-0.02em;color:#020617;text-align:center;">
      ${input.afterReview ? 'Final decision: account permanently blocked' : 'Your account has been permanently blocked'}
    </h1>
    <p style="margin:0 0 16px 0;font-size:14.5px;line-height:1.65;color:#334155;">
      ${introHtml}
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
      <tr>
        <td style="padding:16px 18px;">
          <p style="margin:0 0 6px 0;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;">
            Termination date
          </p>
          <p style="margin:0 0 14px 0;font-size:14px;font-weight:600;color:#0f172a;">
            ${safeDate}
          </p>
          <p style="margin:0 0 6px 0;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;">
            Confirmed violation
          </p>
          <p style="margin:0 0 6px 0;font-size:14px;font-weight:600;color:#0f172a;">
            ${safeTitle}
          </p>
          <p style="margin:0;font-size:13.5px;line-height:1.6;color:#475569;">
            ${safeExplanation}
          </p>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 14px 0;font-size:14.5px;line-height:1.65;color:#334155;">
      <strong style="color:#0f172a;">Permanent deletion of data:</strong> Every service, API key, database entry, catalog index, and file stored in Cloudflare R2 belonging to this account has been permanently erased and cannot be restored.
    </p>
    <p style="margin:0;font-size:14.5px;line-height:1.65;color:#334155;">
      <strong style="color:#0f172a;">No appeals accepted:</strong> This termination is final and absolute. No appeals will be reviewed for permanently blocked accounts, and this email address cannot be reactivated or used to open a new account.
    </p>`;

  return { subject, html: wrapEmailShell(subject, innerHtml), text };
}

export async function sendModerationNoticeEmail(
  input: SendModerationEmailInput,
): Promise<SendModerationEmailResult> {
  const apiKey = getResendApiKey();
  if (!apiKey) {
    return { sent: false, error: 'RESEND_API_KEY no configurada.' };
  }

  const message =
    input.kind === 'block'
      ? buildBlockEmail(input)
      : input.kind === 'restored'
        ? buildRestoredEmail(input)
        : buildReviewEmail(input);

  try {
    const response = await fetch(RESEND_API_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        from: getResendFromEmail(),
        to: [input.toEmail],
        subject: message.subject,
        html: message.html,
        text: message.text,
        ...(input.kind === 'review' ? { reply_to: APPEALS_EMAIL } : {}),
      }),
    });

    const json = (await response.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!response.ok) {
      const apiMsg =
        typeof json?.message === 'string' && json.message.trim()
          ? json.message.trim()
          : `Error HTTP ${response.status} al enviar correo.`;
      return { sent: false, error: apiMsg };
    }

    const emailId = typeof json?.id === 'string' ? json.id : undefined;
    return { sent: true, emailId };
  } catch {
    return { sent: false, error: 'No se pudo conectar con Resend.' };
  }
}

export const DEFAULT_BRAND_BASE_URL = 'https://www.botvexapi.com';
export const WELCOME_EMAIL_MAX_ACCOUNT_AGE_MS = 24 * 60 * 60 * 1000;
const WELCOME_EMAIL_MAX_FUTURE_SKEW_MS = 5 * 60 * 1000;

export function resolveSafeBrandBaseUrl(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const candidates = [
    cleanEnv(env.APP_URL),
    cleanEnv(env.RENDER_EXTERNAL_URL),
    DEFAULT_BRAND_BASE_URL,
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // try next candidate
    }
  }
  return DEFAULT_BRAND_BASE_URL;
}

export function isEligibleForWelcomeEmail(
  createdAtIso: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!createdAtIso || typeof createdAtIso !== 'string') return false;
  const createdMs = Date.parse(createdAtIso);
  if (!Number.isFinite(createdMs)) return false;
  const ageMs = nowMs - createdMs;
  return (
    ageMs >= -WELCOME_EMAIL_MAX_FUTURE_SKEW_MS &&
    ageMs <= WELCOME_EMAIL_MAX_ACCOUNT_AGE_MS
  );
}

export interface BuildWelcomeEmailInput {
  toEmail: string;
  displayName?: string | null;
  baseUrl?: string;
}

export function buildWelcomeEmail(input: BuildWelcomeEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const rawBase = (input.baseUrl || DEFAULT_BRAND_BASE_URL).trim();
  let safeOrigin = DEFAULT_BRAND_BASE_URL;
  try {
    const parsed = new URL(rawBase);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      safeOrigin = parsed.origin;
    }
  } catch {
    safeOrigin = DEFAULT_BRAND_BASE_URL;
  }

  const trimmedName =
    typeof input.displayName === 'string'
      ? input.displayName.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 60)
      : '';
  const greetingName = trimmedName ? trimmedName.split(/\s+/)[0] : '';
  const greetingLine = greetingName ? `Hi ${greetingName},` : 'Hello,';
  const safeGreetingLine = escapeHtml(greetingLine);
  const safeEmail = escapeHtml(input.toEmail);

  const links = {
    home: safeOrigin,
    contentPolicy: `${safeOrigin}/politicas-de-contenido`,
    privacyPolicy: `${safeOrigin}/politicas-de-privacidad`,
    terms: `${safeOrigin}/terminos-y-condiciones`,
    cookiePolicy: `${safeOrigin}/politicas-de-cookies`,
    refundPolicy: `${safeOrigin}/politicas-de-reembolso`,
  };

  const subject = 'Welcome to the Search Link family!';

  const text = [
    'Search Link Corp — BotVex API',
    '',
    'WELCOME TO THE SEARCH LINK FAMILY!',
    '',
    greetingLine,
    '',
    `Congratulations and welcome to Search Link! Your account (${input.toEmail}) is now active, and we are genuinely excited to have you with us.`,
    '',
    'WHAT YOU CAN DO',
    '- Turn product links or uploaded images into structured, searchable catalogs.',
    '- Organize products cleanly by category and subcategory for your store or application.',
    '- Access your catalog data through fast, reliable BotVex API endpoints and monitor usage from your workspace.',
    '',
    'PLEASE KEEP IN MIND (WHAT NOT TO DO)',
    '- Do not upload explicit, sexually suggestive, violent, hateful, dangerous, or illegal content.',
    '- Do not submit blank/solid images, isolated numbers, memes, chat screenshots, or content unrelated to real products or services.',
    '- Do not upload materials you do not have permission to use, abuse platform rate limits, or attempt to bypass security controls.',
    '',
    'Keeping your catalogs clean and compliant helps protect everyone on the platform and ensures the best performance for your projects.',
    '',
    `Open Search Link: ${links.home}`,
    '',
    'POLICIES & DOCUMENTATION',
    `Content Policy: ${links.contentPolicy}`,
    `Terms & Conditions: ${links.terms}`,
    `Privacy Policy: ${links.privacyPolicy}`,
    `Cookie Policy: ${links.cookiePolicy}`,
    `Refund Policy: ${links.refundPolicy}`,
    '',
    'Warm regards,',
    'The Search Link Family',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;background-color:#ffffff;">
    <tr>
      <td style="padding:32px 24px 40px 24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;background-color:#ffffff;">
          <tr>
            <td style="padding:0 0 24px 0;">
              <img src="${BRAND_LOGO_URL}" alt="Search Link" width="44" height="44" style="display:block;border:0;border-radius:10px;" />
              <p style="margin:10px 0 0 0;font-size:13px;font-weight:600;letter-spacing:0.01em;color:#475569;">
                Search Link Corp &middot; BotVex API
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0;">
              <h1 style="margin:0 0 18px 0;font-size:24px;line-height:1.3;font-weight:700;letter-spacing:-0.02em;color:#020617;">
                Welcome to the Search Link family!
              </h1>
              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#334155;">
                ${safeGreetingLine}
              </p>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.65;color:#334155;">
                Congratulations on joining <strong style="color:#0f172a;">Search Link</strong>! Your account (<strong style="color:#0f172a;">${safeEmail}</strong>) is ready, and we are thrilled to welcome you to the family. Here is a quick overview to help you get started right away.
              </p>

              <p style="margin:0 0 10px 0;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#2563eb;">
                What you can do
              </p>
              <ul style="margin:0 0 24px 0;padding-left:20px;font-size:15px;line-height:1.7;color:#334155;">
                <li style="margin-bottom:6px;">Turn product links or uploaded images into structured, searchable catalogs.</li>
                <li style="margin-bottom:6px;">Organize items automatically with clear names, descriptions, categories, and subcategories.</li>
                <li style="margin:0;">Connect your catalog to your apps or storefront using fast BotVex API endpoints and manage your services from one workspace.</li>
              </ul>

              <p style="margin:0 0 10px 0;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;">
                Friendly guidelines &middot; what not to do
              </p>
              <ul style="margin:0 0 26px 0;padding-left:20px;font-size:15px;line-height:1.7;color:#475569;">
                <li style="margin-bottom:6px;">Do not upload explicit, violent, hateful, dangerous, or illegal content.</li>
                <li style="margin-bottom:6px;">Avoid blank or solid-color images, pure numbers, memes, chat screenshots, or anything unrelated to real commercial products or services.</li>
                <li style="margin:0;">Do not upload assets you do not have permission to use, spam endpoints, or attempt to bypass platform limits or security controls.</li>
              </ul>

              <p style="margin:0 0 18px 0;font-size:15px;line-height:1.65;color:#334155;">
                We are glad you are here. Ready to build your first catalog?
              </p>
              <p style="margin:0 0 32px 0;">
                <a href="${escapeHtml(links.home)}" style="display:inline-block;padding:11px 28px;background-color:#2563eb;color:#ffffff;font-size:14.5px;font-weight:600;text-decoration:none;border-radius:999px;">
                  Open Search Link
                </a>
              </p>

              <hr style="border:0;border-top:1px solid #e2e8f0;margin:0 0 20px 0;" />

              <p style="margin:0 0 8px 0;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;">
                Policies &amp; documentation
              </p>
              <p style="margin:0 0 18px 0;font-size:13.5px;line-height:1.8;color:#64748b;">
                <a href="${escapeHtml(links.contentPolicy)}" style="color:#2563eb;text-decoration:none;font-weight:500;">Content Policy</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(links.terms)}" style="color:#2563eb;text-decoration:none;font-weight:500;">Terms &amp; Conditions</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(links.privacyPolicy)}" style="color:#2563eb;text-decoration:none;font-weight:500;">Privacy Policy</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(links.cookiePolicy)}" style="color:#2563eb;text-decoration:none;font-weight:500;">Cookie Policy</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(links.refundPolicy)}" style="color:#2563eb;text-decoration:none;font-weight:500;">Refund Policy</a>
              </p>
              <p style="margin:0;font-size:12.5px;line-height:1.5;color:#94a3b8;">
                Sent on behalf of Search Link Corp &middot; Parent company of BotVex API
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, html, text };
}

export async function sendWelcomeEmail(
  input: BuildWelcomeEmailInput,
): Promise<SendModerationEmailResult> {
  const apiKey = getResendApiKey();
  if (!apiKey) {
    return { sent: false, error: 'RESEND_API_KEY no configurada.' };
  }

  const message = buildWelcomeEmail({
    toEmail: input.toEmail,
    displayName: input.displayName,
    baseUrl: input.baseUrl ?? resolveSafeBrandBaseUrl(),
  });

  try {
    const response = await fetch(RESEND_API_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        from: getResendFromEmail(),
        to: [input.toEmail],
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
    });

    const json = (await response.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!response.ok) {
      const apiMsg =
        typeof json?.message === 'string' && json.message.trim()
          ? json.message.trim()
          : `Error HTTP ${response.status} al enviar correo de bienvenida.`;
      return { sent: false, error: apiMsg };
    }

    const emailId = typeof json?.id === 'string' ? json.id : undefined;
    return { sent: true, emailId };
  } catch {
    return { sent: false, error: 'No se pudo conectar con Resend.' };
  }
}

function getHeaderString(
  headers: IncomingHttpHeaders,
  name: string,
): string {
  const raw = headers[name] ?? headers[name.toLowerCase()];
  if (typeof raw === 'string') return raw.trim();
  if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0].trim();
  return '';
}

function safeEqualUtf8(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export interface ResendWebhookVerificationResult {
  ok: boolean;
  status: number;
  error?: string;
  eventType?: string;
  emailId?: string;
}

export function verifyAndParseResendWebhook(input: {
  headers: IncomingHttpHeaders;
  rawBody: string;
}): ResendWebhookVerificationResult {
  const secret = getResendWebhookSecret();
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error: 'RESEND_WEBHOOK_SECRET no configurada.',
    };
  }

  const svixId = getHeaderString(input.headers, 'svix-id');
  const svixTimestamp = getHeaderString(input.headers, 'svix-timestamp');
  const svixSignature = getHeaderString(input.headers, 'svix-signature');

  if (!svixId || !svixTimestamp || !svixSignature) {
    return {
      ok: false,
      status: 400,
      error: 'Faltan cabeceras de firma Svix.',
    };
  }

  const tsNum = Number(svixTimestamp);
  const nowSec = Math.floor(Date.now() / 1000);
  if (
    !Number.isFinite(tsNum) ||
    Math.abs(nowSec - tsNum) > WEBHOOK_TOLERANCE_SECONDS
  ) {
    return {
      ok: false,
      status: 400,
      error: 'Timestamp de webhook inválido o expirado.',
    };
  }

  const keyMaterial = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  let signingKey: Buffer;
  try {
    signingKey = Buffer.from(keyMaterial, 'base64');
  } catch {
    return { ok: false, status: 500, error: 'Secreto de webhook inválido.' };
  }

  const signedPayload = `${svixId}.${svixTimestamp}.${input.rawBody}`;
  const expectedSig = crypto
    .createHmac('sha256', signingKey)
    .update(signedPayload, 'utf8')
    .digest('base64');

  const candidates = svixSignature
    .split(/\s+/)
    .map((entry) => entry.trim())
    .filter(Boolean);

  const matched = candidates.some((entry) => {
    const [version, sig] = entry.split(',');
    return version === 'v1' && Boolean(sig) && safeEqualUtf8(sig, expectedSig);
  });

  if (!matched) {
    return { ok: false, status: 401, error: 'Firma de webhook inválida.' };
  }

  try {
    const parsed = JSON.parse(input.rawBody) as Record<string, unknown>;
    const eventType = typeof parsed?.type === 'string' ? parsed.type : undefined;
    const data =
      parsed?.data && typeof parsed.data === 'object'
        ? (parsed.data as Record<string, unknown>)
        : null;
    const emailId =
      typeof data?.email_id === 'string' ? data.email_id : undefined;
    return { ok: true, status: 200, eventType, emailId };
  } catch {
    return { ok: false, status: 400, error: 'Payload JSON inválido.' };
  }
}
