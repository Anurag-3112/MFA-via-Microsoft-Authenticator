import { useEffect, useState } from 'react';
import { api } from './api/client.js';
import { initFormAriaSync } from './utils/formAriaSync.js';
import { AuthForm } from './components/AuthForm.jsx';
import { MfaSetupPage } from './components/MfaSetupPage.jsx';
import { MfaVerifyPage } from './components/MfaVerifyPage.jsx';
import { DashboardPage } from './components/DashboardPage.jsx';

const TOKEN_STORAGE_KEY = 'mfa_auth_token';

export function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '');
  const [user, setUser] = useState(null);
  const [mfaChallenge, setMfaChallenge] = useState(null);
  const [justEnabledMfa, setJustEnabledMfa] = useState(false);
  const [loadingSession, setLoadingSession] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
  const [dbWarning, setDbWarning] = useState('');

  useEffect(() => {
    return initFormAriaSync();
  }, []);

  useEffect(() => {
    let active = true;
    api
      .health()
      .then(() => {
        if (active) setDbWarning('');
      })
      .catch((err) => {
        if (active && err.status === 503) {
          setDbWarning(err.message);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!token) {
      setLoadingSession(false);
      return;
    }

    let active = true;
    setLoadingSession(true);
    api
      .me(token)
      .then((data) => {
        if (active) {
          setUser(data.user);
        }
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken('');
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  function handleLoginSuccess(newToken, loggedInUser) {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(loggedInUser);
    setMfaChallenge(null);
    setJustEnabledMfa(false);
  }

  function handleMfaChallenge(challenge) {
    setMfaChallenge(challenge);
    setJustEnabledMfa(false);
  }

  function handleMfaEnabled(updatedUser) {
    setUser(updatedUser);
    setJustEnabledMfa(true);
  }

  function handleSignOut() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken('');
    setUser(null);
    setMfaChallenge(null);
    setJustEnabledMfa(false);
  }

  return (
    <main className="app-shell">
      {dbWarning && (
        <div className="banner banner-warning" role="status">
          <span role="img" aria-label="Warning">⚠️</span>
          <span>{dbWarning}</span>
        </div>
      )}

      <div className="auth-card">
        <header className="brand-header">
          <div className="brand-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <div>
            <h1 className="brand-title">MFA Auth</h1>
            <p className="brand-subtitle">Microsoft Authenticator TOTP Security</p>
          </div>
        </header>

        {loadingSession ? (
          <p role="status">Checking session...</p>
        ) : user ? (
          user.mfaEnabled ? (
            <DashboardPage
              user={user}
              justEnabledMfa={justEnabledMfa}
              onSignOut={handleSignOut}
            />
          ) : (
            <MfaSetupPage
              token={token}
              user={user}
              onMfaEnabled={handleMfaEnabled}
              onSignOut={handleSignOut}
            />
          )
        ) : mfaChallenge ? (
          <MfaVerifyPage
            mfaToken={mfaChallenge.mfaToken}
            email={mfaChallenge.email}
            onVerified={handleLoginSuccess}
            onBackToLogin={() => setMfaChallenge(null)}
          />
        ) : (
          <AuthForm
            onLoginSuccess={handleLoginSuccess}
            onMfaChallenge={handleMfaChallenge}
          />
        )}
      </div>
    </main>
  );
}

export default App;
