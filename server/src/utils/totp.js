import speakeasy from 'speakeasy';
import QRCode from 'qrcode';

const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;
const TOTP_WINDOW = 1;

/**
 * Generates a Base32 TOTP secret, an otpauth:// URI compatible with
 * Microsoft Authenticator, and a PNG QR code Data URL.
 */
export async function generateTotpSetup({ email, issuer = 'MFA Auth' }) {
  const secret = speakeasy.generateSecret({
    length: 20,
    name: `${issuer}:${email}`,
    issuer,
  });

  // Build an explicit RFC 6238 otpauth URI with SHA1, 6 digits, 30s period
  // for strict compatibility with Microsoft Authenticator.
  const encodedLabel = `${encodeURIComponent(issuer)}:${encodeURIComponent(email)}`;
  const params = new URLSearchParams({
    secret: secret.base32,
    issuer,
    algorithm: 'SHA1',
    digits: String(TOTP_DIGITS),
    period: String(TOTP_STEP_SECONDS),
  });
  const otpauthUrl = `otpauth://totp/${encodedLabel}?${params.toString()}`;

  const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl, {
    width: 240,
    margin: 2,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });

  return {
    base32Secret: secret.base32,
    otpauthUrl,
    qrCodeDataUrl,
    issuer,
    account: email,
  };
}

/**
 * Verifies a 6-digit TOTP code against a Base32 secret with replay protection.
 */
export function verifyTotpCode({ secret, token, lastVerifiedStep = null }) {
  const normalizedToken = String(token || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(normalizedToken)) {
    return { valid: false, reason: 'Enter a valid 6-digit verification code.' };
  }

  const deltaResult = speakeasy.totp.verifyDelta({
    secret,
    encoding: 'base32',
    token: normalizedToken,
    step: TOTP_STEP_SECONDS,
    digits: TOTP_DIGITS,
    algorithm: 'sha1',
    window: TOTP_WINDOW,
  });

  if (!deltaResult) {
    return {
      valid: false,
      reason: 'Invalid or expired code. Check Microsoft Authenticator and try again.',
    };
  }

  const currentStep = Math.floor(Date.now() / 1000 / TOTP_STEP_SECONDS) + deltaResult.delta;
  if (lastVerifiedStep !== null && currentStep <= lastVerifiedStep) {
    return {
      valid: false,
      reason: 'This code has already been used. Wait for the next 6-digit code in your app.',
    };
  }

  return { valid: true, step: currentStep };
}
