export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

const API_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? window.location.origin : 'http://localhost:5000')
).replace(/\/$/, '');

export function getStoredSession(): AuthSession | null {
  try {
    const value = localStorage.getItem('loopx_auth');
    return value ? (JSON.parse(value) as AuthSession) : null;
  } catch {
    localStorage.removeItem('loopx_auth');
    return null;
  }
}

export function saveSession(session: AuthSession) {
  localStorage.setItem('loopx_auth', JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem('loopx_auth');
}

export async function validateSession(token: string): Promise<boolean> {
  const response = await fetch(`${API_URL}/api/protected`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.ok;
}

export async function login(email: string, password: string): Promise<AuthSession> {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await response.json();

  if (!response.ok || !data.success || !data.token || !data.user) {
    throw new Error(data.message || 'Unable to sign in');
  }

  return { token: data.token, user: data.user };
}

export async function authenticatedRequest(path: string, options: RequestInit = {}) {
  const session = getStoredSession();
  if (!session) throw new Error('Your session expired. Please sign in again.');

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
      Authorization: `Bearer ${session.token}`,
    },
  });
  const data = await response.json();

  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'Payroll request failed');
  }
  return data;
}
