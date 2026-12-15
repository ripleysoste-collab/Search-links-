import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  buildBillingStatusResponse,
  resolveCreemEnvironment,
  resolveSafeBillingReturnBaseUrl,
  verifyCreemWebhookSignature,
} from './creemBilling.ts';

function withEnv(
  patch: Record<string, string | undefined>,
  fn: () => void,
): void {
  const previous: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(patch)) {
    previous[key] = process.env[key];
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
  try {
    fn();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

test('verifyCreemWebhookSignature validates HMAC-SHA256 hex digest and rejects tampering', () => {
  const secret = 'whsec_test_secret_123';
  const payload = JSON.stringify({
    id: 'evt_123',
    eventType: 'checkout.completed',
    object: { id: 'ch_123' },
  });
  const validSignature = crypto
    .createHmac('sha256', secret)
    .update(Buffer.from(payload, 'utf8'))
    .digest('hex');

  withEnv({ CREEM_WEBHOOK_SECRET: secret }, () => {
    assert.equal(verifyCreemWebhookSignature(payload, validSignature), true);
    assert.equal(verifyCreemWebhookSignature(payload + ' ', validSignature), false);
    assert.equal(verifyCreemWebhookSignature(payload, 'deadbeef'), false);
    assert.equal(verifyCreemWebhookSignature(payload, undefined), false);
  });
});

test('resolveCreemEnvironment detects test vs production from API key prefix and env override', () => {
  withEnv({ CREEM_API_KEY: 'creem_test_abc', CREEM_ENV: undefined }, () => {
    assert.equal(resolveCreemEnvironment(), 'test');
  });

  withEnv({ CREEM_API_KEY: 'creem_live_xyz', CREEM_ENV: undefined }, () => {
    assert.equal(resolveCreemEnvironment(), 'production');
  });

  withEnv({ CREEM_API_KEY: 'creem_prod_key_without_live_prefix', CREEM_ENV: undefined }, () => {
    assert.equal(resolveCreemEnvironment(), 'production');
  });

  withEnv({ CREEM_API_KEY: 'creem_live_xyz', CREEM_ENV: 'test' }, () => {
    assert.equal(resolveCreemEnvironment(), 'test');
  });
});

test('buildBillingStatusResponse isolates test billing metadata from production mode', () => {
  const appMetadata = {
    plan: 'pro',
    tier: 'pro',
    billing: {
      provider: 'creem',
      environment: 'test',
      customerId: 'cust_test_1',
      subscriptionId: 'sub_test_1',
      status: 'active',
      planTier: 'pro',
    },
  };

  withEnv({ CREEM_API_KEY: 'creem_live_xyz', CREEM_ENV: 'production' }, () => {
    const prodStatus = buildBillingStatusResponse('user@example.com', appMetadata);
    assert.equal(prodStatus.planTier, 'free');
    assert.equal(prodStatus.hasActiveSubscription, false);
    assert.equal(prodStatus.hasCustomerPortal, false);
  });

  withEnv({ CREEM_API_KEY: 'creem_test_xyz', CREEM_ENV: 'test' }, () => {
    const testStatus = buildBillingStatusResponse('user@example.com', appMetadata);
    assert.equal(testStatus.planTier, 'pro');
    assert.equal(testStatus.hasActiveSubscription, true);
    assert.equal(testStatus.hasCustomerPortal, true);
  });
});

test('resolveSafeBillingReturnBaseUrl blocks untrusted external redirect targets', () => {
  withEnv({ APP_URL: 'https://botvexapi.com', ALLOWED_ORIGINS: 'https://botvexapi.com' }, () => {
    const headers = { host: 'botvexapi.com', 'x-forwarded-proto': 'https' };
    assert.equal(
      resolveSafeBillingReturnBaseUrl(headers, 'https://evil.example/phish'),
      'https://botvexapi.com/planes',
    );
    assert.equal(
      resolveSafeBillingReturnBaseUrl(headers, 'https://botvexapi.com/planes?foo=bar'),
      'https://botvexapi.com/planes',
    );
  });
});
