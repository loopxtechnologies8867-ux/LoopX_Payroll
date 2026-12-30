import { useEffect, useState } from 'react';
import { LoopXProvider } from './store/LoopXContext';
import { ToastContainer } from './components/UI';
import { LoginScreen } from './components/LoginScreen';
import {
  clearSession,
  getStoredSession,
  validateSession,
  type AuthSession,
} from './auth';
import { AdminPortal } from './portals/AdminPortal';
import { FinancePortal } from './portals/FinancePortal';
import { ClientPortal } from './portals/ClientPortal';
import { EmployeePortal } from './portals/EmployeePortal';
import type { PortalRole } from './types';

function resolveInitialRole(): PortalRole {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'finance' || hash === 'client' || hash === 'employee' || hash === 'admin') {
    return hash;
  }
  return 'admin';
}

function LoopXApp() {
  const [role, setRole] = useState<PortalRole>(resolveInitialRole);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const stored = getStoredSession();
    if (!stored) {
      setCheckingSession(false);
      return;
    }

    validateSession(stored.token)
      .then((valid) => {
        if (valid) {
          setSession(stored);
        } else {
          clearSession();
        }
      })
      .catch(() => clearSession())
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRole(resolveInitialRole());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleSwitchPortal = (nextRole: PortalRole) => {
    setRole(nextRole);
    window.location.hash = nextRole;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  if (checkingSession) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-light-surface-container-low">
        <p className="font-label text-label-md">Checking session...</p>
      </main>
    );
  }

  if (!session) {
    return <LoginScreen onAuthenticated={setSession} />;
  }

  return (
    <>
      {role === 'admin' && <AdminPortal onSwitchPortal={handleSwitchPortal} />}
      {role === 'finance' && <FinancePortal onSwitchPortal={handleSwitchPortal} />}
      {role === 'client' && <ClientPortal onSwitchPortal={handleSwitchPortal} />}
      {role === 'employee' && <EmployeePortal onSwitchPortal={handleSwitchPortal} />}
      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <LoopXProvider>
      <LoopXApp />
    </LoopXProvider>
  );
}
