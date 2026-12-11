import { useEffect, useId, useRef, useState } from 'react';
import { api } from '../api/client.js';

export function MfaVerifyPage({ mfaToken, email, onVerified, onBackToLogin }) {
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const headingRef = useRef(null);
  const headingId = useId();
  const codeHintId = useId();
  const codeErrorId = useId();

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await api.verifyMfaLogin({ mfaToken, code });
      onVerified(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby={headingId}>
      <h2 ref={headingRef} tabIndex={-1} id={headingId} className="page-heading">
        Two-factor verification
      </h2>
      <p className="page-lead">
        Signing in as <strong>{email}</strong>. Open Microsoft Authenticator to get your code.
      </p>

      {error && (
        <div className="banner banner-error" role="alert">
          <span role="img" aria-label="Error">❌</span>
          <span>{error}</span>
        </div>
      )}

      <form method="POST" onSubmit={handleSubmit} aria-labelledby={headingId}>
        <div className="field">
          <label htmlFor="login-totp-code">
            Authenticator code <span className="required-mark" aria-hidden="true">*</span>
          </label>
          <p id={codeHintId} className="hint">
            Enter the 6-digit code from Microsoft Authenticator.
          </p>
          <input
            type="text"
            id="login-totp-code"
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

        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Verifying...' : 'Verify code'}
        </button>

        <button type="button" className="btn-secondary" onClick={onBackToLogin}>
          Back to sign in
        </button>
      </form>
    </section>
  );
}
