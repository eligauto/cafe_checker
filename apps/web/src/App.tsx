import { useCallback, useEffect, useState } from 'react';
import { getSession, type Session } from './api.js';
import { Closing } from './Closing.js';
import { LoginForm } from './LoginForm.js';

export function App() {
  const [session, setSession] = useState<Session | 'checking'>('checking');
  const signOut = useCallback(() => setSession('signed-out'), []);

  useEffect(() => {
    if (session === 'checking') void getSession().then(setSession);
  }, [session]);

  return (
    <main>
      <h1>Café Kitchen</h1>
      {session === 'signed-out' && <LoginForm onSignedIn={() => setSession('signed-in')} />}
      {session === 'signed-in' && <Closing onSignedOut={signOut} />}
      {session === 'unreachable' && (
        <>
          <p role="alert">Cannot reach the kitchen list.</p>
          <button type="button" onClick={() => setSession('checking')}>
            Retry
          </button>
        </>
      )}
    </main>
  );
}
