import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import speakeasy from 'speakeasy';
import { generateTotpSetup, verifyTotpCode } from '../src/utils/totp.js';
import { signAuthToken, signMfaToken, verifyMfaToken } from '../src/middleware/auth.js';
import { createApp } from '../src/app.js';

test('generateTotpSetup produces a Microsoft Authenticator compatible otpauth URI and PNG QR data URL', async () => {
  const setup = await generateTotpSetup({
    email: 'alice@example.com',
    issuer: 'MFA Auth',
  });

  assert.ok(setup.base32Secret.length >= 16);
  assert.ok(setup.qrCodeDataUrl.startsWith('data:image/png;base64,'));
  assert.equal(setup.issuer, 'MFA Auth');
  assert.equal(setup.account, 'alice@example.com');

  const parsed = new URL(setup.otpauthUrl);
  assert.equal(parsed.protocol, 'otpauth:');
  assert.equal(parsed.hostname, 'totp');
  assert.equal(parsed.searchParams.get('secret'), setup.base32Secret);
  assert.equal(parsed.searchParams.get('issuer'), 'MFA Auth');
  assert.equal(parsed.searchParams.get('algorithm'), 'SHA1');
  assert.equal(parsed.searchParams.get('digits'), '6');
  assert.equal(parsed.searchParams.get('period'), '30');
});

test('verifyTotpCode validates 6-digit codes and prevents replay in the same time step', async () => {
  const setup = await generateTotpSetup({
    email: 'bob@example.com',
    issuer: 'MFA Auth',
  });

  const validCode = speakeasy.totp({
    secret: setup.base32Secret,
    encoding: 'base32',
    step: 30,
    digits: 6,
    algorithm: 'sha1',
  });

  const firstAttempt = verifyTotpCode({
    secret: setup.base32Secret,
    token: validCode,
    lastVerifiedStep: null,
  });
  assert.equal(firstAttempt.valid, true);
  assert.equal(typeof firstAttempt.step, 'number');

  // Replay with the same code in the same step must be rejected
  const replayAttempt = verifyTotpCode({
    secret: setup.base32Secret,
    token: validCode,
    lastVerifiedStep: firstAttempt.step,
  });
  assert.equal(replayAttempt.valid, false);
  assert.match(replayAttempt.reason, /already been used/i);

  // Non-6-digit codes must be rejected
  const malformedAttempt = verifyTotpCode({
    secret: setup.base32Secret,
    token: '123',
    lastVerifiedStep: null,
  });
  assert.equal(malformedAttempt.valid, false);
});

test('JWT helpers distinguish full auth tokens from short-lived MFA verification tokens', () => {
  const authToken = signAuthToken('user-123');
  assert.throws(() => verifyMfaToken(authToken), /Invalid MFA verification token/);

  const mfaToken = signMfaToken('user-123');
  assert.equal(verifyMfaToken(mfaToken), 'user-123');
});

test('Express app returns 503 on /api/health and DB-backed routes when MongoDB is disconnected', async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const { port } = server.address();
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(healthRes.status, 503);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.ok, false);
    assert.equal(healthBody.database, 'disconnected');

    const regRes = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password1!',
      }),
    });
    assert.equal(regRes.status, 503);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
