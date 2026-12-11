const API_BASE = '/api';

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.error || data.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  health() {
    return request('/health');
  },
  register({ name, email, password }) {
    return request('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
  },
  login({ email, password }) {
    return request('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  },
  me(token) {
    return request('/auth/me', { token });
  },
  setupMfa(token) {
    return request('/mfa/setup', {
      method: 'POST',
      token,
    });
  },
  verifyMfaSetup(token, code) {
    return request('/mfa/verify-setup', {
      method: 'POST',
      token,
      body: { code },
    });
  },
  verifyMfaLogin({ mfaToken, code }) {
    return request('/mfa/verify-login', {
      method: 'POST',
      body: { mfaToken, code },
    });
  },
};
