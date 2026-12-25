import { useCallback, useEffect, useState } from 'react';
import { getHome, getSession, type Screen, type Session } from './api.js';
import { Closing } from './Closing.js';
import { LoginForm } from './LoginForm.js';
import { Opening } from './Opening.js';

const screens: Record<Screen, string> = { opening: 'Opening', closing: 'Closing' };

export function App() {
  const [session, setSession] = useState<Session | 'checking'>('checking');
  const [screen, setScreen] = useState<Screen>();
  const signOut = useCallback(() => setSession('signed-out'), []);

  useEffect(() => {
    if (session === 'checking') void getSession().then(setSession);
  }, [session]);

  useEffect(() => {
    if (session !== 'signed-in') return;
    void getHome().then((home) => {
      // A tab the chef has already tapped wins over the clock.
      setScreen((chosen) => chosen ?? (typeof home === 'string' ? 'closing' : home.screen));
    });
  }, [session]);

  return (
    <main>
      <h1>Café Kitchen</h1>
      {session === 'signed-out' && <LoginForm onSignedIn={() => setSession('signed-in')} />}
      {session === 'signed-in' && (
        <>
          <nav>
            {(Object.keys(screens) as Screen[]).map((key) => (
              <button
                key={key}
                type="button"
                aria-current={screen === key ? 'page' : undefined}
                onClick={() => setScreen(key)}
              >
                {screens[key]}
              </button>
            ))}
          </nav>
          {screen === 'opening' && <Opening onSignedOut={signOut} />}
          {screen === 'closing' && <Closing onSignedOut={signOut} />}
        </>
      )}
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
