const SENSITIVE_INTERNAL_ERROR_PATTERN =
  /\b(ECONNREFUSED|ECONNRESET|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|EPIPE|ERR_[A-Z0-9_]+|PGRST\d*|SQLSTATE|postgres(?:ql)?|postgrest|supabase|cloudflare|pixabay|pexels|groq|gemini|s3|r2_?[a-z_]*|bucket|endpoint|authorization|bearer|token|secret|api_?key|jwt|stack|node_modules|syntax error|permission denied|violates|has no field|does not exist|undefined_column|undefined_table|undefined_function|invalid input syntax|null value in column|duplicate key|foreign key|check constraint|plpgsql|schema\s+cache|database|sqlite|sql\b|record\s+"|column\s+"|relation\s+"|table\s+"|constraint\s+"|function\s+public\.|trigger\s+"?)\b|(?:[a-z]:\\|\/(?:app|usr|var|home|etc)\/)|https?:\/\/[^\s]+|at\s+[A-Za-z0-9_.$]+\s+\(/i;

export const PUBLIC_SERVICE_UNDER_REVIEW_MESSAGE =
  'En estos momentos no podemos completar esta acción. Estamos en revisión, intenta más tarde.';

export function sanitizePublicErrorMessage(
  err: unknown,
  fallback: string = PUBLIC_SERVICE_UNDER_REVIEW_MESSAGE,
  maxLength = 180,
): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : '';

  const trimmed = raw.replace(/\s+/g, ' ').trim();
  if (!trimmed) {
    return fallback;
  }

  if (SENSITIVE_INTERNAL_ERROR_PATTERN.test(trimmed)) {
    return fallback;
  }

  return trimmed.slice(0, maxLength);
}
