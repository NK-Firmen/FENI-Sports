import { useState } from 'preact/hooks';
import { useAppState, setState, enterApp, toast } from '../state.js';
import { LogoLockup, IconMail } from '../components/Icons.jsx';

function Shell({ children }) {
  return (
    <main class="screen" style={{ paddingTop: 'calc(var(--safe-top) + 56px)' }}>
      <LogoLockup />
      <div class="mt-24">{children}</div>
    </main>
  );
}

function useSubmit() {
  const { store } = useAppState();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async (fn) => {
    setErr(''); setBusy(true);
    try { await fn(); } catch (e) { console.error(e); setErr(store.errorText(e)); } finally { setBusy(false); }
  };
  return { busy, err, run, setErr };
}

export function AuthScreen() {
  const { authView } = useAppState();
  if (authView === 'register') return <Register />;
  if (authView === 'forgot') return <Forgot />;
  if (authView === 'verify') return <Verify />;
  if (authView === 'setup') return <Setup />;
  if (authView === 'denied') return <Denied />;
  if (authView === 'error') return <ErrorView />;
  return <Login />;
}

function Login() {
  const { store } = useAppState();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const { busy, err, run } = useSubmit();
  return (
    <Shell>
      <h1 class="display display-m">Anmelden</h1>
      <form class="stack mt-16" onSubmit={(e) => { e.preventDefault(); run(() => store.signIn(email, pw)); }}>
        <div class="field"><label for="li-mail">E-Mail</label><input id="li-mail" class="input" type="email" autocomplete="email" inputMode="email" value={email} onInput={(e) => setEmail(e.currentTarget.value)} required /></div>
        <div class="field"><label for="li-pw">Passwort</label><input id="li-pw" class="input" type="password" autocomplete="current-password" value={pw} onInput={(e) => setPw(e.currentTarget.value)} required /></div>
        {err && <p class="error" role="alert">{err}</p>}
        <button class="btn mt-8" type="submit" disabled={busy}>{busy ? 'Einen Moment …' : 'Anmelden'}</button>
      </form>
      <div class="between mt-16">
        <button class="text-btn" onClick={() => setState({ authView: 'forgot' })}>Passwort vergessen?</button>
        <button class="text-btn" onClick={() => setState({ authView: 'register' })}>Konto erstellen</button>
      </div>
    </Shell>
  );
}

function Register() {
  const { store } = useAppState();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const { busy, err, run, setErr } = useSubmit();
  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) { setErr('Bitte gib deinen Namen ein.'); return; }
    run(async () => { await store.signUp(name, email, pw); setState({ authView: 'verify' }); });
  };
  return (
    <Shell>
      <h1 class="display display-m">Konto erstellen</h1>
      <p class="muted mt-8">Danach bekommst du eine E-Mail zum Bestätigen. Der Admin eurer Gruppe muss deine E-Mail außerdem freischalten.</p>
      <form class="stack mt-16" onSubmit={submit}>
        <div class="field"><label for="rg-name">Name</label><input id="rg-name" class="input" autocomplete="name" value={name} onInput={(e) => setName(e.currentTarget.value)} required /></div>
        <div class="field"><label for="rg-mail">E-Mail</label><input id="rg-mail" class="input" type="email" autocomplete="email" inputMode="email" value={email} onInput={(e) => setEmail(e.currentTarget.value)} required /></div>
        <div class="field"><label for="rg-pw">Passwort, mindestens 6 Zeichen</label><input id="rg-pw" class="input" type="password" autocomplete="new-password" minLength={6} value={pw} onInput={(e) => setPw(e.currentTarget.value)} required /></div>
        {err && <p class="error" role="alert">{err}</p>}
        <button class="btn mt-8" type="submit" disabled={busy}>{busy ? 'Einen Moment …' : 'Konto erstellen'}</button>
      </form>
      <button class="text-btn mt-16" onClick={() => setState({ authView: 'login' })}>Ich habe schon ein Konto</button>
    </Shell>
  );
}

function Forgot() {
  const { store } = useAppState();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, err, run } = useSubmit();
  return (
    <Shell>
      <h1 class="display display-m">Passwort vergessen</h1>
      {sent ? <p class="mt-12">Wir haben dir einen Link zum Zurücksetzen geschickt. Schau auch im Spam-Ordner nach.</p> : (
        <form class="stack mt-16" onSubmit={(e) => { e.preventDefault(); run(async () => { await store.resetPassword(email); setSent(true); }); }}>
          <div class="field"><label for="fg-mail">E-Mail</label><input id="fg-mail" class="input" type="email" autocomplete="email" inputMode="email" value={email} onInput={(e) => setEmail(e.currentTarget.value)} required /></div>
          {err && <p class="error" role="alert">{err}</p>}
          <button class="btn" type="submit" disabled={busy}>Link schicken</button>
        </form>
      )}
      <button class="text-btn mt-16" onClick={() => setState({ authView: 'login' })}>Zurück zur Anmeldung</button>
    </Shell>
  );
}

function Verify() {
  const { store, user } = useAppState();
  const { busy, err, run, setErr } = useSubmit();
  const check = () => run(async () => {
    const u = await store.refreshUser();
    if (u && u.emailVerified) { setState({ user: u }); await enterApp(); } else setErr('Noch nicht bestätigt. Tippe auf den Link in der E-Mail und versuch es dann noch einmal.');
  });
  return (
    <Shell>
      <IconMail size={40} color="var(--red-text)" />
      <h1 class="display display-m mt-12">E-Mail bestätigen</h1>
      <p class="mt-8">Wir haben eine E-Mail an <strong>{user?.email}</strong> geschickt. Tippe auf den Link darin und komm dann hierher zurück.</p>
      <p class="muted small mt-8">Nichts angekommen? Schau im Spam-Ordner nach.</p>
      {err && <p class="error mt-12" role="alert">{err}</p>}
      <button class="btn mt-16" onClick={check} disabled={busy}>Ich habe bestätigt</button>
      <button class="btn secondary mt-12" onClick={() => run(async () => { await store.resendVerification(); toast('E-Mail ist unterwegs.'); })} disabled={busy}>E-Mail erneut schicken</button>
      <button class="text-btn mt-16" onClick={() => store.signOut()}>Abmelden</button>
    </Shell>
  );
}

function Setup() {
  const { store } = useAppState();
  const [name, setName] = useState('FENI Sports');
  const { busy, err, run } = useSubmit();
  return (
    <Shell>
      <h1 class="display display-m">Gruppe einrichten</h1>
      <p class="mt-8">Du bist die erste Person in der App. Du wirst Admin und kannst danach unter Profil die E-Mails deiner Trainingspartner freischalten.</p>
      <form class="stack mt-16" onSubmit={(e) => { e.preventDefault(); run(async () => { await store.createGroup(name); await enterApp(); }); }}>
        <div class="field"><label for="gp-name">Name der Gruppe</label><input id="gp-name" class="input" value={name} onInput={(e) => setName(e.currentTarget.value)} /></div>
        {err && <p class="error" role="alert">{err}</p>}
        <button class="btn" type="submit" disabled={busy}>Gruppe anlegen</button>
      </form>
      <button class="text-btn mt-16" onClick={() => store.signOut()}>Abmelden</button>
    </Shell>
  );
}

function Denied() {
  const { store, user } = useAppState();
  const { busy, run } = useSubmit();
  return (
    <Shell>
      <h1 class="display display-m">Noch nicht freigeschaltet</h1>
      <p class="mt-8">Deine E-Mail <strong>{user?.email}</strong> ist noch nicht für die Gruppe freigeschaltet. Bitte den Admin, sie unter Profil → Gruppe hinzuzufügen.</p>
      <button class="btn mt-16" disabled={busy} onClick={() => run(enterApp)}>Erneut prüfen</button>
      <button class="text-btn mt-16" onClick={() => store.signOut()}>Abmelden</button>
    </Shell>
  );
}

function ErrorView() {
  const { error, store } = useAppState();
  return (
    <Shell>
      <h1 class="display display-m">Keine Verbindung</h1>
      <p class="mt-8">{error || 'Die Daten konnten nicht geladen werden.'}</p>
      <button class="btn mt-16" onClick={enterApp}>Noch einmal versuchen</button>
      <button class="text-btn mt-16" onClick={() => store.signOut()}>Abmelden</button>
    </Shell>
  );
}
