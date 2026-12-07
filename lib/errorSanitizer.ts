const SENSITIVE_INTERNAL_ERROR_PATTERN =
  /\b(ECONNREFUSED|ECONNRESET|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|EPIPE|ERR_[A-Z0-9_]+|PGRST\d*|SQLSTATE|postgres|postgrest|supabase|cloudflare|pixabay|pexels|groq|gemini|s3|r2_?[a-z_]*|bucket|endpoint|authorization|bearer|token|secret|api_?key|jwt|stack|node_modules|syntax error|permission denied|violates|column\s+"|relation\s+"|function\s+public\.)\b|(?:[a-z]:\\|\/(?:app|usr|var|home|etc)\/)|https?:\/\/[^\s]+|at\s+[A-Za-z0-9_.$]+\s+\(/i;

export function sanitizePublicErrorMessage(
  err: unknown,
  fallback: string,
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
