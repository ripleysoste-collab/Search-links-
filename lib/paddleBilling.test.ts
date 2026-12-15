import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  createPaddleCheckoutIntent,
  getBillingSummaryFromUser,
  getPaddleEnvironment,
  getPublicBillingConfig,
  verifyPaddleWebhookSignature,
} from './paddleBilling';

function signPaddlePayload(secret: string, timestamp: number, body: string): string {
  const digest = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}:${body}`)
    .digest('hex');
  return `ts=${timestamp};h1=${digest}`;
}

test('getPaddleEnvironment switches cleanly between sandbox and production', () => {
  const prev = process.env.PADDLE_ENV;
  try {
    delete process.env.PADDLE_ENV;
    assert.equal(getPaddleEnvironment(), 'sandbox');

    process.env.PADDLE_ENV = 'production';
    assert.equal(getPaddleEnvironment(), 'production');

    process.env.PADDLE_ENV = 'live';
    assert.equal(getPaddleEnvironment(), 'production');
  } finally {
    if (prev === undefined) delete process.env.PADDLE_ENV;
    else process.env.PADDLE_ENV = prev;
  }
});

test('createPaddleCheckoutIntent returns production-appropriate missing config error when PADDLE_ENV=production', async () => {
  const prevEnv = process.env.PADDLE_ENV;
  const prevToken = process.env.PADDLE_CLIENT_TOKEN;
  const prevPrice = process.env.PADDLE_PRICE_ID_PLUS;
  try {
    process.env.PADDLE_ENV = 'production';
    delete process.env.PADDLE_CLIENT_TOKEN;
    delete process.env.PADDLE_PRICE_ID_PLUS;

    const config = getPublicBillingConfig();
    assert.equal(config.environment, 'production');
    assert.equal(config.configured, false);

    const intent = await createPaddleCheckoutIntent(
      {
        userId: '11111111-1111-4111-8111-111111111111',
        email: 'cliente@empresa.com',
        accessToken: 'tok',
        appMetadata: {},
      },
      'plus',
    );
    assert.equal(intent.ok, false);
    if (!intent.ok) {
      assert.equal(intent.status, 503);
      assert.equal(intent.error.includes('Sandbox'), false);
      assert.equal(intent.error.includes('Paddle'), true);
    }
  } finally {
    if (prevEnv === undefined) delete process.env.PADDLE_ENV;
    else process.env.PADDLE_ENV = prevEnv;
    if (prevToken === undefined) delete process.env.PADDLE_CLIENT_TOKEN;
    else process.env.PADDLE_CLIENT_TOKEN = prevToken;
    if (prevPrice === undefined) delete process.env.PADDLE_PRICE_ID_PLUS;
    else process.env.PADDLE_PRICE_ID_PLUS = prevPrice;
  }
});

test('getBillingSummaryFromUser isolates sandbox billing state once PADDLE_ENV=production', () => {
  const prevEnv = process.env.PADDLE_ENV;
  try {
    process.env.PADDLE_ENV = 'production';

    const sandboxSubscriber = {
      userId: '22222222-2222-4222-8222-222222222222',
      email: 'agency@cliente.com',
      accessToken: 'tok',
      appMetadata: {
        plan: 'pro',
        tier: 'pro',
        billing: {
          provider: 'paddle',
          environment: 'sandbox',
          customerId: 'ctm_sandbox123456',
          subscriptionId: 'sub_sandbox123456',
          status: 'active',
          currentPeriodEnd: '2027-01-01T00:00:00.000Z',
        },
      },
    };

    const prodSummary = getBillingSummaryFromUser(sandboxSubscriber);
    assert.equal(prodSummary.planTier, 'free');
    assert.equal(prodSummary.hasActiveSubscription, false);
    assert.equal(prodSummary.hasCustomerPortal, false);
    assert.equal(prodSummary.subscriptionId, null);

    const liveSubscriber = {
      userId: '33333333-3333-4333-8333-333333333333',
      email: 'pro@cliente.com',
      accessToken: 'tok',
      appMetadata: {
        plan: 'pro',
        tier: 'pro',
        billing: {
          provider: 'paddle',
          environment: 'production',
          customerId: 'ctm_live123456',
          subscriptionId: 'sub_live123456',
          status: 'active',
          currentPeriodEnd: '2027-01-01T00:00:00.000Z',
        },
      },
    };

    const liveSummary = getBillingSummaryFromUser(liveSubscriber);
    assert.equal(liveSummary.planTier, 'pro');
    assert.equal(liveSummary.hasActiveSubscription, true);
    assert.equal(liveSummary.hasCustomerPortal, true);
    assert.equal(liveSummary.subscriptionId, 'sub_live123456');
  } finally {
    if (prevEnv === undefined) delete process.env.PADDLE_ENV;
    else process.env.PADDLE_ENV = prevEnv;
  }
});

test('verifyPaddleWebhookSignature accepts valid signed webhooks and rejects tampering or stale timestamps', () => {
  const secret = 'pdl_ntfset_test_secret_123456';
  const payload = JSON.stringify({ event_id: 'evt_1', event_type: 'subscription.activated' });
  const nowSec = Math.floor(Date.now() / 1000);

  const validSig = signPaddlePayload(secret, nowSec, payload);
  assert.deepEqual(
    verifyPaddleWebhookSignature(Buffer.from(payload, 'utf8'), validSig, secret),
    { valid: true },
  );

  const tampered = verifyPaddleWebhookSignature(
    Buffer.from('{"event_id":"evt_2"}', 'utf8'),
    validSig,
    secret,
  );
  assert.equal(tampered.valid, false);
  assert.equal(tampered.reason, 'signature_mismatch');

  const staleSig = signPaddlePayload(secret, nowSec - 900, payload);
  const staleRes = verifyPaddleWebhookSignature(
    Buffer.from(payload, 'utf8'),
    staleSig,
    secret,
  );
  assert.equal(staleRes.valid, false);
  assert.equal(staleRes.reason, 'stale_timestamp');
});
