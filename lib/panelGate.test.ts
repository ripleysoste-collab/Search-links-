import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import {
  MIN_RECOVERY_PATH_LENGTH,
  issueGateToken,
  isValidConfiguredRecoveryPath,
  normalizeRecoveryPathCandidate,
  verifyGateToken,
  verifyPanelRecoveryAccess,
  verifyPanelStageTokens,
} from './panelGate.ts';
import {
  PayloadTooLargeError,
  readBoundedJsonRequestBody,
  type VercelLikeRequest,
} from './vercelHttp.ts';

test('stage-1 gate token cannot be replayed as a stage-2 vault token', () => {
  const now = Date.now();
  const userId = '11111111-1111-4111-8111-111111111111';

  const gateIssued = issueGateToken(userId, now, 'gate');
  const vaultIssued = issueGateToken(userId, now, 'vault');

  // Strict kind enforcement at verifyGateToken level
  assert.ok(verifyGateToken(gateIssued.token, userId, now, 'gate'));
  assert.equal(verifyGateToken(gateIssued.token, userId, now, 'vault'), null);

  assert.ok(verifyGateToken(vaultIssued.token, userId, now, 'vault'));
  assert.equal(verifyGateToken(vaultIssued.token, userId, now, 'gate'), null);

  // Replaying gateToken in both headers fails Stage 3 verification
  const replayAttempt = verifyPanelStageTokens({
    userId,
    now,
    headers: {
      'x-panel-gate-token': gateIssued.token,
      'x-panel-vault-token': gateIssued.token,
    },
  });
  assert.equal(replayAttempt.ok, false);
  if (!replayAttempt.ok) {
    assert.equal(replayAttempt.code, 'VAULT_EXPIRED');
  }

  // Swapping vaultToken into gate header fails Stage 1 check
  const swapAttempt = verifyPanelStageTokens({
    userId,
    now,
    headers: {
      'x-panel-gate-token': vaultIssued.token,
      'x-panel-vault-token': gateIssued.token,
    },
  });
  assert.equal(swapAttempt.ok, false);
  if (!swapAttempt.ok) {
    assert.equal(swapAttempt.code, 'GATE_EXPIRED');
  }

  // Valid separate tokens for the right user pass cleanly
  const validPair = verifyPanelStageTokens({
    userId,
    now,
    headers: {
      'x-panel-gate-token': gateIssued.token,
      'x-panel-vault-token': vaultIssued.token,
    },
  });
  assert.equal(validPair.ok, true);
});

test('panel gate tokens are bound to userId and expiration timestamp', () => {
  const now = Date.now();
  const ownerId = '11111111-1111-4111-8111-111111111111';
  const otherId = '22222222-2222-4222-8222-222222222222';

  const gateIssued = issueGateToken(ownerId, now, 'gate');
  const vaultIssued = issueGateToken(ownerId, now, 'vault');

  const wrongUser = verifyPanelStageTokens({
    userId: otherId,
    now,
    headers: {
      'x-panel-gate-token': gateIssued.token,
      'x-panel-vault-token': vaultIssued.token,
    },
  });
  assert.equal(wrongUser.ok, false);

  const expired = verifyPanelStageTokens({
    userId: ownerId,
    now: now + 20 * 60 * 1000,
    headers: {
      'x-panel-gate-token': gateIssued.token,
      'x-panel-vault-token': vaultIssued.token,
    },
  });
  assert.equal(expired.ok, false);
});

test('readBoundedJsonRequestBody rejects oversized admin payloads before buffering', async () => {
  const oversizedJson = JSON.stringify({ padding: 'x'.repeat(20 * 1024) });
  const stream = Readable.from([Buffer.from(oversizedJson, 'utf8')]) as unknown as VercelLikeRequest;

  await assert.rejects(
    () => readBoundedJsonRequestBody(stream, 16 * 1024),
    (err: unknown) => err instanceof PayloadTooLargeError,
  );
});

test('recovery path validation enforces >= 100 chars and blocks reserved prefixes', () => {
  const shortPath = `/${'a'.repeat(MIN_RECOVERY_PATH_LENGTH - 1)}`;
  const validPath = `/${'aB3_'.repeat(30)}`; // 120 chars

  assert.equal(isValidConfiguredRecoveryPath(shortPath), false);
  assert.equal(isValidConfiguredRecoveryPath(`/api/${'x'.repeat(110)}`), false);
  assert.equal(isValidConfiguredRecoveryPath(`/auth/${'x'.repeat(110)}`), false);
  assert.equal(isValidConfiguredRecoveryPath(validPath), true);
  assert.equal(
    normalizeRecoveryPathCandidate(`https://botvexapi.com${validPath}/?foo=bar#baz`),
    validPath.slice(1),
  );
});

test('verifyPanelRecoveryAccess verifies exact secret path, scopes token, and rate-limits guesses', () => {
  const prevRecoveryEnv = process.env.ADMIN_PANEL_RECOVERY_PATH;
  const secretSlug = 'Rec_7xK9mP2qL4vN8wR1tZ5yB3nF6hJ0cD8sA2eG4uW9pQ7rT1yX3zV5bN8mK0jL';
  const longSecret = `${secretSlug}${secretSlug}`; // 126 chars
  const now = Date.now();

  try {
    delete process.env.ADMIN_PANEL_RECOVERY_PATH;
    const unconfigured = verifyPanelRecoveryAccess({
      headers: { 'x-forwarded-for': '203.0.113.10' },
      pathname: `/${longSecret}`,
      now,
    });
    assert.equal(unconfigured.ok, true);
    if (unconfigured.ok) {
      assert.equal(unconfigured.matched, false);
    }

    process.env.ADMIN_PANEL_RECOVERY_PATH = `/${longSecret}`;

    const wrong = verifyPanelRecoveryAccess({
      headers: { 'x-forwarded-for': '203.0.113.11' },
      pathname: `/${'z'.repeat(126)}`,
      now,
    });
    assert.equal(wrong.ok, true);
    if (wrong.ok) {
      assert.equal(wrong.matched, false);
    }

    const valid = verifyPanelRecoveryAccess({
      headers: { 'x-forwarded-for': '203.0.113.11' },
      pathname: `/${longSecret}`,
      now,
    });
    assert.equal(valid.ok, true);
    assert.ok(valid.ok && valid.matched && typeof valid.recoveryToken === 'string');

    if (valid.ok && valid.recoveryToken) {
      const resumed = verifyPanelRecoveryAccess({
        headers: { 'x-forwarded-for': '203.0.113.11' },
        recoveryToken: valid.recoveryToken,
        now: now + 60_000,
      });
      assert.equal(resumed.ok, true);
      if (resumed.ok) {
        assert.equal(resumed.matched, true);
      }

      // Recovery token cannot bypass Stage 1 gate or Stage 2 vault checks
      assert.equal(
        verifyGateToken(valid.recoveryToken, 'panel:recovery-session', now, 'gate'),
        null,
      );
      assert.equal(
        verifyGateToken(valid.recoveryToken, 'panel:recovery-session', now, 'vault'),
        null,
      );
    }

    // Repeated failed guesses from one IP trigger rate lock (429)
    for (let i = 0; i < 12; i++) {
      verifyPanelRecoveryAccess({
        headers: { 'x-forwarded-for': '203.0.113.99' },
        pathname: `/${'x'.repeat(120)}`,
        now,
      });
    }
    const locked = verifyPanelRecoveryAccess({
      headers: { 'x-forwarded-for': '203.0.113.99' },
      pathname: `/${longSecret}`,
      now,
    });
    assert.equal(locked.ok, false);
    if (!locked.ok) {
      assert.equal(locked.status, 429);
      assert.equal(locked.code, 'LOCKED');
    }
  } finally {
    if (prevRecoveryEnv === undefined) {
      delete process.env.ADMIN_PANEL_RECOVERY_PATH;
    } else {
      process.env.ADMIN_PANEL_RECOVERY_PATH = prevRecoveryEnv;
    }
  }
});
