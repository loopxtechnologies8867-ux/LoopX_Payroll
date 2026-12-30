import { useState } from 'react';
import { Lock, LogIn } from 'lucide-react';
import { LoopXLogo } from './LoopXLogo';
import { login, saveSession, type AuthSession } from '../auth';

export function LoginScreen({ onAuthenticated }: { onAuthenticated: (session: AuthSession) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const session = await login(email.trim(), password);
      saveSession(session);
      onAuthenticated(session);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-light-surface-container-low flex items-center justify-center p-5">
      <section className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-xl p-8">
        <div className="mb-8">
          <LoopXLogo />
          <h1 className="font-headline text-headline-lg mt-6">Admin sign in</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Enter your LoopX administrator credentials.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block">
            <span className="font-label text-label-sm text-light-on-surface-variant">Email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded border border-light-outline px-3 py-2.5 bg-light-surface-container-lowest"
              placeholder="admin@loopxtechnologies.com"
            />
          </label>

          <label className="block">
            <span className="font-label text-label-sm text-light-on-surface-variant">Password</span>
            <span className="relative block mt-1.5">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-light-on-surface-variant" />
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded border border-light-outline pl-10 pr-3 py-2.5 bg-light-surface-container-lowest"
                placeholder="Enter your password"
              />
            </span>
          </label>

          {error && (
            <p role="alert" className="rounded bg-light-error-container text-light-on-error-container px-3 py-2 font-body text-body-sm">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded bg-light-primary text-light-on-primary px-4 py-3 font-label disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  );
}
