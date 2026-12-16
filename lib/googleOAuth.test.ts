import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  clearPendingGoogleOAuthStatesForTest,
  exchangeDirectGoogleOAuthCode,
  isDirectGoogleOAuthConfigured,
  resolveGoogleOAuthRedirectOrigin,
  startDirectGoogleOAuthSession,
} from './googleOAuth';

const TEST_ENV: NodeJS.ProcessEnv = {
  NODE_ENV: 'production',
  GOOGLE_CLIENT_ID: '123456-test.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'GOCSPX-test-secret',
  ALLOWED_ORIGINS: 'https://www.botvexapi.com,https://botvexapi.com',
};

test('isDirectGoogleOAuthConfigured requires both client ID and secret', () => {
  assert.equal(isDirectGoogleOAuthConfigured(TEST_ENV), true);
  assert.equal(
    isDirectGoogleOAuthConfigured({
      GOOGLE_CLIENT_ID: '123456-test.apps.googleusercontent.com',
    }),
    false,
  );
  assert.equal(isDirectGoogleOAuthConfigured({}), false);
});

test('resolveGoogleOAuthRedirectOrigin uses allowlisted custom domain and rejects untrusted origins', () => {
  assert.equal(
    resolveGoogleOAuthRedirectOrigin(
      { origin: 'https://www.botvexapi.com' },
      'https://www.botvexapi.com',
      TEST_ENV,
    ),
    'https://www.botvexapi.com',
  );

  assert.equal(
    resolveGoogleOAuthRedirectOrigin(
      { origin: 'https://evil.example.com' },
      'https://evil.example.com',
      TEST_ENV,
    ),
    'https://www.botvexapi.com',
  );

  assert.equal(
    resolveGoogleOAuthRedirectOrigin(
      { origin: 'https://www.botvexapi.com' },
      'https://www.botvexapi.com',
      {
        ...TEST_ENV,
        APP_URL: 'https://ais-dev-example.run.app',
      },
    ),
    'https://ais-dev-example.run.app',
  );
});

test('startDirectGoogleOAuthSession generates Google auth URL without supabase.co and hashes nonce', () => {
  clearPendingGoogleOAuthStatesForTest();
  const res = startDirectGoogleOAuthSession({
    clientProof: 'client-proof-1234567890',
    clientOrigin: 'https://www.botvexapi.com',
    headers: { origin: 'https://www.botvexapi.com' },
    env: TEST_ENV,
  });

  assert.equal(res.ok, true);
  if (!res.ok) return;

  const parsed = new URL(res.authUrl);
  assert.equal(parsed.origin, 'https://accounts.google.com');
  assert.equal(
    parsed.searchParams.get('redirect_uri'),
    'https://www.botvexapi.com/auth/callback',
  );
  assert.equal(parsed.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(parsed.searchParams.get('nonce'));
  assert.equal(res.authUrl.includes('supabase.co'), false);
});

test('exchangeDirectGoogleOAuthCode enforces proof, single-use state, and returns idToken + raw nonce', async () => {
  clearPendingGoogleOAuthStatesForTest();
  const clientProof = 'proof-abcdef-0123456789';
  const startRes = startDirectGoogleOAuthSession({
    clientProof,
    clientOrigin: 'https://www.botvexapi.com',
    headers: { origin: 'https://www.botvexapi.com' },
    env: TEST_ENV,
  });
  assert.equal(startRes.ok, true);
  if (!startRes.ok) return;

  const googleUrl = new URL(startRes.authUrl);
  const sentHashedNonce = googleUrl.searchParams.get('nonce');

  let capturedForm: URLSearchParams | null = null;
  const mockFetch = (async (_url: unknown, init?: RequestInit) => {
    capturedForm = new URLSearchParams(String(init?.body || ''));
    return new Response(JSON.stringify({ id_token: 'mock.google.jwt' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  const exchangeRes = await exchangeDirectGoogleOAuthCode(
    {
      code: 'google-auth-code-123',
      state: startRes.state,
      clientProof,
      env: TEST_ENV,
    },
    mockFetch,
  );

  assert.equal(exchangeRes.ok, true);
  if (!exchangeRes.ok) return;
  assert.equal(exchangeRes.idToken, 'mock.google.jwt');
  assert.equal(
    crypto.createHash('sha256').update(exchangeRes.nonce, 'utf8').digest('hex'),
    sentHashedNonce,
  );
  assert.ok(capturedForm);
  assert.equal(
    (capturedForm as URLSearchParams).get('redirect_uri'),
    'https://www.botvexapi.com/auth/callback',
  );
  assert.equal(
    (capturedForm as URLSearchParams).get('client_secret'),
    TEST_ENV.GOOGLE_CLIENT_SECRET,
  );

  // Replay with same state must fail
  const replayRes = await exchangeDirectGoogleOAuthCode(
    {
      code: 'google-auth-code-123',
      state: startRes.state,
      clientProof,
      env: TEST_ENV,
    },
    mockFetch,
  );
  assert.equal(replayRes.ok, false);
});

test('exchangeDirectGoogleOAuthCode rejects mismatched clientProof', async () => {
  clearPendingGoogleOAuthStatesForTest();
  const startRes = startDirectGoogleOAuthSession({
    clientProof: 'legit-client-proof-123456',
    clientOrigin: 'https://www.botvexapi.com',
    headers: { origin: 'https://www.botvexapi.com' },
    env: TEST_ENV,
  });
  assert.equal(startRes.ok, true);
  if (!startRes.ok) return;

  const badProofRes = await exchangeDirectGoogleOAuthCode({
    code: 'google-auth-code-123',
    state: startRes.state,
    clientProof: 'attacker-wrong-proof-123456',
    env: TEST_ENV,
  });
  assert.equal(badProofRes.ok, false);
  if (!badProofRes.ok) {
    assert.equal(badProofRes.status, 403);
  }
});
