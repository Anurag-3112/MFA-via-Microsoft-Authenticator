import { Router } from 'express';
import User from '../models/User.js';
import {
  requireAuth,
  requireDbConnection,
  signAuthToken,
  verifyMfaToken,
} from '../middleware/auth.js';
import { generateTotpSetup, verifyTotpCode } from '../utils/totp.js';

const router = Router();

router.use(requireDbConnection);

/**
 * Generates a fresh TOTP secret and QR code for Microsoft Authenticator enrollment.
 */
router.post('/setup', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select('+mfaTempSecret');
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    if (user.mfaEnabled) {
      return res.status(409).json({ error: 'Multi-factor authentication is already enabled.' });
    }

    const issuer = process.env.MFA_ISSUER || 'MFA Auth';
    const setup = await generateTotpSetup({ email: user.email, issuer });

    user.mfaTempSecret = setup.base32Secret;
    await user.save();

    return res.json({
      qrCodeDataUrl: setup.qrCodeDataUrl,
      issuer: setup.issuer,
      account: setup.account,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * Verifies the initial 6-digit code from Microsoft Authenticator and activates MFA.
 */
router.post('/verify-setup', requireAuth, async (req, res, next) => {
  try {
    const code = req.body?.code;
    const user = await User.findById(req.userId).select('+mfaTempSecret +mfaLastVerifiedStep');
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    if (user.mfaEnabled) {
      return res.status(409).json({ error: 'Multi-factor authentication is already enabled.' });
    }

    if (!user.mfaTempSecret) {
      return res.status(400).json({
        error: 'MFA setup has not been started. Generate a QR code first.',
      });
    }

    const result = verifyTotpCode({
      secret: user.mfaTempSecret,
      token: code,
      lastVerifiedStep: user.mfaLastVerifiedStep,
    });

    if (!result.valid) {
      return res.status(400).json({ error: result.reason });
    }

    user.mfaSecret = user.mfaTempSecret;
    user.mfaTempSecret = null;
    user.mfaEnabled = true;
    user.mfaLastVerifiedStep = result.step;
    await user.save();

    return res.json({
      message: 'Microsoft Authenticator has been linked to your account.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * Completes password + 2FA login using the short-lived mfaToken and 6-digit TOTP code.
 */
router.post('/verify-login', async (req, res, next) => {
  try {
    const mfaToken = String(req.body?.mfaToken || '');
    const code = req.body?.code;

    if (!mfaToken) {
      return res.status(400).json({ error: 'MFA session token is required.' });
    }

    let userId;
    try {
      userId = verifyMfaToken(mfaToken);
    } catch {
      return res.status(401).json({
        error: 'Your verification session expired. Please sign in again.',
      });
    }

    const user = await User.findById(userId).select('+mfaSecret +mfaLastVerifiedStep');
    if (!user || !user.mfaEnabled || !user.mfaSecret) {
      return res.status(401).json({ error: 'MFA is not configured for this account.' });
    }

    const result = verifyTotpCode({
      secret: user.mfaSecret,
      token: code,
      lastVerifiedStep: user.mfaLastVerifiedStep,
    });

    if (!result.valid) {
      return res.status(401).json({ error: result.reason });
    }

    user.mfaLastVerifiedStep = result.step;
    await user.save();

    const token = signAuthToken(user._id.toString());
    return res.json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
