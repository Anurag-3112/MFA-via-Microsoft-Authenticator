import { useId, useState } from 'react';
import { api } from '../api/client.js';
import { PasswordField } from './PasswordField.jsx';

export function AuthForm({ onLoginSuccess, onMfaChallenge }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const headingId = useId();
  const nameErrorId = useId();
  const emailHintId = useId();
  const emailErrorId = useId();

  const isRegister = mode === 'register';

  function switchMode(nextMode) {
    setMode(nextMode);
    setServerError('');
    setPassword('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');
    setSubmitting(true);

    try {
      if (isRegister) {
        const data = await api.register({ name, email, password });
        onLoginSuccess(data.token, data.user);
      } else {
        const data = await api.login({ email, password });
        if (data.mfaRequired) {
          onMfaChallenge({
            mfaToken: data.mfaToken,
            email: data.email,
          });
        } else {
          onLoginSuccess(data.token, data.user);
        }
      }
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby={headingId}>
      <div className="mode-tabs" role="tablist" aria-label="Authentication mode">
        <button
          type="button"
          role="tab"
          aria-selected={!isRegister}
          className="mode-tab"
          onClick={() => switchMode('login')}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isRegister}
          className="mode-tab"
          onClick={() => switchMode('register')}
        >
          Create account
        </button>
      </div>

      <h2 id={headingId} className="page-heading">
        {isRegister ? 'Create your account' : 'Sign in to your account'}
      </h2>
      <p className="page-lead">
        {isRegister
          ? 'Register first, then scan the QR code with Microsoft Authenticator.'
          : 'Sign in with your email and password to continue.'}
      </p>

      {serverError && (
        <div className="banner banner-error" role="alert">
          <span role="img" aria-label="Error">❌</span>
          <span>{serverError}</span>
        </div>
      )}

      <form
        key={mode}
        method="POST"
        onSubmit={handleSubmit}
        aria-labelledby={headingId}
      >
        {isRegister && (
          <div className="field">
            <label htmlFor="full-name">
              Full name <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              type="text"
              id="full-name"
              name="full-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              pattern="[\p{L}\.\- ]+"
              maxLength={100}
              enterKeyHint="next"
              required
              data-error={nameErrorId}
            />
            <div id={nameErrorId} className="error-msg">
              <span role="img" aria-label="Error">❌</span> Please enter your full name using letters, spaces, dots, or hyphens.
            </div>
          </div>
        )}

        <div className="field">
          <label htmlFor="email">
            Email address <span className="required-mark" aria-hidden="true">*</span>
          </label>
          <span id={emailHintId} className="hint">
            Format: you@example.com
          </span>
          <input
            type="email"
            id="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            required
            aria-describedby={emailHintId}
            data-error={emailErrorId}
          />
          <div id={emailErrorId} className="error-msg">
            <span role="img" aria-label="Error">❌</span> Enter an email address in the format you@example.com.
          </div>
        </div>

        <PasswordField
          id={isRegister ? 'new-password' : 'current-password'}
          name={isRegister ? 'new-password' : 'current-password'}
          label={isRegister ? 'New password' : 'Password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          enforceComplexity={isRegister}
          enterKeyHint="done"
        />

        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting
            ? isRegister
              ? 'Creating account...'
              : 'Signing in...'
            : isRegister
              ? 'Create account'
              : 'Sign in'}
        </button>
      </form>
    </section>
  );
}
