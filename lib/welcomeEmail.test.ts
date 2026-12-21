import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildWelcomeEmail,
  DEFAULT_BRAND_BASE_URL,
  isEligibleForWelcomeEmail,
  resolveSafeBrandBaseUrl,
  WELCOME_EMAIL_MAX_ACCOUNT_AGE_MS,
} from './resendEmail.ts';

test('buildWelcomeEmail renders branded English welcome email with logo, guidance, and policy links', () => {
  const email = buildWelcomeEmail({
    toEmail: 'newuser@example.com',
    displayName: 'Alex Rivera',
    baseUrl: 'https://www.botvexapi.com',
  });

  assert.equal(email.subject, 'Welcome to the Search Link family!');
  assert.ok(email.html.includes('https://www.botvexapi.com/favicon-512x512.png'));
  assert.ok(email.html.includes('Hi Alex,'));
  assert.ok(email.html.includes('Welcome to the Search Link family!'));
  assert.ok(email.html.includes('What you can do'));
  assert.ok(email.html.includes('what not to do'));
  assert.ok(email.html.includes('https://www.botvexapi.com/politicas-de-contenido'));
  assert.ok(email.html.includes('https://www.botvexapi.com/terminos-y-condiciones'));
  assert.ok(email.html.includes('https://www.botvexapi.com/politicas-de-privacidad'));
  assert.ok(email.html.includes('https://www.botvexapi.com/politicas-de-cookies'));
  assert.ok(email.html.includes('https://www.botvexapi.com/politicas-de-reembolso'));
  assert.ok(email.text.includes('WELCOME TO THE SEARCH LINK FAMILY!'));
  assert.ok(email.text.includes('https://www.botvexapi.com/politicas-de-privacidad'));
});

test('buildWelcomeEmail escapes untrusted displayName and email values safely', () => {
  const email = buildWelcomeEmail({
    toEmail: 'a<b>@example.com',
    displayName: '<script>alert(1)</script>',
    baseUrl: 'javascript:alert(1)',
  });

  assert.ok(!email.html.includes('<script>'));
  assert.ok(email.html.includes('&lt;script&gt;'));
  assert.ok(!email.html.includes('javascript:alert(1)'));
  assert.ok(email.html.includes(`${DEFAULT_BRAND_BASE_URL}/politicas-de-privacidad`));
});

test('isEligibleForWelcomeEmail allows only accounts created within 24h', () => {
  const now = Date.parse('2026-12-21T20:00:00.000Z');
  assert.equal(isEligibleForWelcomeEmail('2026-12-21T19:55:00.000Z', now), true);
  assert.equal(
    isEligibleForWelcomeEmail(
      new Date(now - WELCOME_EMAIL_MAX_ACCOUNT_AGE_MS + 1000).toISOString(),
      now,
    ),
    true,
  );
  assert.equal(
    isEligibleForWelcomeEmail(
      new Date(now - WELCOME_EMAIL_MAX_ACCOUNT_AGE_MS - 1000).toISOString(),
      now,
    ),
    false,
  );
  assert.equal(isEligibleForWelcomeEmail('not-a-date', now), false);
  assert.equal(isEligibleForWelcomeEmail(null, now), false);
});

test('resolveSafeBrandBaseUrl strips path and ignores unsafe schemes', () => {
  assert.equal(
    resolveSafeBrandBaseUrl({ APP_URL: 'https://botvexapi.com/some/path?x=1' }),
    'https://botvexapi.com',
  );
  assert.equal(
    resolveSafeBrandBaseUrl({ APP_URL: 'javascript:alert(1)' }),
    DEFAULT_BRAND_BASE_URL,
  );
  assert.equal(resolveSafeBrandBaseUrl({}), DEFAULT_BRAND_BASE_URL);
});
