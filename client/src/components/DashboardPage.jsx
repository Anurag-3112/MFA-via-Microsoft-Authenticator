import { useEffect, useId, useRef } from 'react';

export function DashboardPage({ user, justEnabledMfa, onSignOut }) {
  const headingRef = useRef(null);
  const headingId = useId();

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section aria-labelledby={headingId}>
      <h2 ref={headingRef} tabIndex={-1} id={headingId} className="page-heading">
        Account secured
      </h2>
      <p className="page-lead">
        You are signed in with multi-factor authentication verified.
      </p>

      {justEnabledMfa && (
        <div className="banner banner-success" role="status">
          <span role="img" aria-label="Success">✅</span>
          <span>
            Microsoft Authenticator is now linked. Next time you sign in, you will be asked for a 6-digit code.
          </span>
        </div>
      )}

      <div className="status-card">
        <div className="status-row">
          <span className="status-label">Name</span>
          <strong>{user.name}</strong>
        </div>
        <div className="status-row">
          <span className="status-label">Email</span>
          <strong>{user.email}</strong>
        </div>
        <div className="status-row">
          <span className="status-label">MFA Status</span>
          <span className="badge-verified">Microsoft Authenticator Active</span>
        </div>
      </div>

      <button type="button" className="btn-secondary" onClick={onSignOut}>
        Sign out (test 2FA login)
      </button>
    </section>
  );
}
