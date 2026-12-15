/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Layout } from './components/Layout';
import { ClientView } from './views/ClientView';
import { TrainerView } from './views/TrainerView';
import { AdminView } from './views/AdminView';
import { LoginView } from './views/LoginView';
import { CouchLandingView } from './views/CouchLandingView';
import { AthleteLandingView } from './views/AthleteLandingView';
import { InviteRegisterView } from './views/InviteRegisterView';
import { FeedbackOverlay } from './components/ui/FeedbackOverlay';
import { useStore } from './store';

export default function App() {
  const { isLoggedIn, currentRole } = useStore();
  const [inviteDismissed, setInviteDismissed] = useState(false);

  const cleanPath = typeof window !== 'undefined'
    ? window.location.pathname.replace(/\/+$/, '').toLowerCase()
    : '';
  const cleanHash = typeof window !== 'undefined'
    ? window.location.hash.replace(/^#\/?/, '').replace(/\/+$/, '').toLowerCase()
    : '';
  const searchParams = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search)
    : null;
  const inviteToken = searchParams?.get('token') || searchParams?.get('invite') || '';

  const isCouchPath =
    cleanPath === '/couch' ||
    cleanPath === '/coach' ||
    cleanHash === 'couch' ||
    cleanHash === 'coach';

  const isAthletePath =
    cleanPath === '/atleta' ||
    cleanPath === '/athlete' ||
    cleanHash === 'atleta' ||
    cleanHash === 'athlete';

  const isInvitePath =
    !inviteDismissed &&
    (cleanPath === '/registro' || cleanHash === 'registro' || Boolean(inviteToken));

  const handleExitInviteRoute = () => {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', '/');
    }
    setInviteDismissed(true);
  };

  return (
    <>
      <FeedbackOverlay />
      {isInvitePath ? (
        <div className="flex flex-col min-h-[100dvh] w-full max-w-full sm:max-w-md mx-auto bg-[var(--color-bg-base)] overflow-y-auto relative">
          <InviteRegisterView token={inviteToken} onExitToApp={handleExitInviteRoute} />
        </div>
      ) : isCouchPath ? (
        <CouchLandingView />
      ) : isAthletePath ? (
        <AthleteLandingView />
      ) : !isLoggedIn ? (
        <div className="flex flex-col min-h-[100dvh] w-full max-w-full sm:max-w-md mx-auto bg-[var(--color-bg-base)] overflow-y-auto relative">
          <LoginView />
        </div>
      ) : (
        <Layout>
          {(activeTab, setActiveTab) => (
            <>
              {currentRole === 'cliente' && <ClientView tab={activeTab} onNavigateTab={setActiveTab} />}
              {currentRole === 'entrenador' && <TrainerView tab={activeTab} onNavigateTab={setActiveTab} />}
              {currentRole === 'admin' && <AdminView tab={activeTab} />}
            </>
          )}
        </Layout>
      )}
    </>
  );
}

