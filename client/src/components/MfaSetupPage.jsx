import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { api } from '../api/client.js';

export function MfaSetupPage({ token, user, onMfaEnabled, onSignOut }) {
  const [qrData, setQrData] = useState(null);
  const [loadingQr, setLoadingQr] = useState(true);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const headingRef = useRef(null);
  const headingId = useId();
  const codeHintId = useId();
  const codeErrorId = useId();

  const loadQrCode = useCallback(async () => {
    setLoadingQr(true);
    setError('');
    try {
      const data = await api.setupMfa(token);
      setQrData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingQr(false);
    }
  }, [token]);

  useEffect(() => {
    headingRef.current?.focus();
    loadQrCode();
  }, [loadQrCode]);

  async function handleVerifySetup(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await api.verifyMfaSetup(token, code);
      onMfaEnabled(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby={headingId}>
      <h2 ref={headingRef} tabIndex={-1} id={headingId} className="page-heading">
        Set up Microsoft Authenticator
      </h2>
      <p className="page-lead">
        Protect <strong>{user.email}</strong> by linking your authenticator app.
      </p>

      <ol className="setup-steps">
        <li>Open the <strong>Microsoft Authenticator</strong> app on your phone.</li>
        <li>Tap <strong>+</strong> (Add account), choose <strong>Other account (Google, Facebook, etc.)</strong>.</li>
        <li>Point your camera at the QR code below, then enter the 6-digit code shown.</li>
      </ol>

      {error && (
        <div className="banner banner-error" role="alert">
          <span role="img" aria-label="Error">❌</span>
          <span>{error}</span>
        </div>
      )}

      <div className="qr-panel">
        {loadingQr ? (
          <p role="status" className="qr-meta">Generating QR code...</p>
        ) : qrData ? (
          <>
            <div className="qr-frame">
              <img
                src={qrData.qrCodeDataUrl}
                alt={`QR code to add ${qrData.account} in Microsoft Authenticator`}
                className="qr-image"
                width={200}
                height={200}
              />
            </div>
            <div className="qr-meta">
              <div>Issuer: <strong>{qrData.issuer}</strong></div>
              <div>Account: <strong>{qrData.account}</strong></div>
            </div>
            <button
              type="button"
              className="link-btn"
              onClick={loadQrCode}
              disabled={loadingQr || submitting}
            >
              Generate a new QR code
            </button>
          </>
        ) : (
          <button type="button" className="btn-secondary" onClick={loadQrCode}>
            Retry generating QR code
          </button>
        )}
      </div>

      <form method="POST" onSubmit={handleVerifySetup} aria-labelledby={headingId}>
        <div className="field">
          <label htmlFor="setup-totp-code">
            6-digit verification code <span className="required-mark" aria-hidden="true">*</span>
          </label>
          <p id={codeHintId} className="hint">
            Enter the 6-digit code displayed in Microsoft Authenticator.
          </p>
          <input
            type="text"
            id="setup-totp-code"
            name="otp"
            className="otp-input"
            value={code}
            onChange={(e) => {
              const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
              setCode(digitsOnly);
              if (error) setError('');
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            enterKeyHint="done"
            aria-describedby={codeHintId}
            data-error={codeErrorId}
            required
          />
          <div id={codeErrorId} className="error-msg">
            <span role="img" aria-label="Error">❌</span> Enter the 6-digit numeric code from Microsoft Authenticator.
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={submitting || loadingQr || !qrData}
        >
          {submitting ? 'Verifying code...' : 'Verify & enable MFA'}
        </button>

        <button type="button" className="btn-secondary" onClick={onSignOut}>
          Sign out
        </button>
      </form>
    </section>
  );
}
