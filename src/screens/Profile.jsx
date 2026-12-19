import { useEffect, useRef, useState } from 'preact/hooks';
import { useAppState, back, saveProfile, savePhoto, toast, setState, enterApp, refreshData } from '../state.js';
import { TopBar, Avatar, Switch, Confirm, Sheet, Segmented } from '../components/ui.jsx';
import { PhotoCropper } from '../components/PhotoCropper.jsx';
import { IconLogout, IconDownload, IconTrash, IconPlus, IconEdit, IconCamera, IconPlay } from '../components/Icons.jsx';
import { TONES, TONE_LENGTHS, SOUND_DEFAULTS, previewTone } from '../lib/sound.js';
import { firstName } from '../lib/calc.js';

export const APP_VERSION = '1.0.0';

export function Profile() {
  const { profile, user, access, members, store, mode, sessions, sports } = useAppState();
  const [editName, setEditName] = useState(false);
  const [name, setName] = useState(profile?.name || '');
  const [emails, setEmails] = useState(access?.group?.emails || []);
  const [newMail, setNewMail] = useState('');
  const [busy, setBusy] = useState(false);
  const [reset, setReset] = useState(false);
  const [photoMenu, setPhotoMenu] = useState(false);
  const [cropFile, setCropFile] = useState(null);
  const fileRef = useRef(null);
  const isAdmin = !!access?.isAdmin;
  const sound = profile?.prefs?.sound !== false;
  const prefs = profile?.prefs || {};
  const tone = TONES.some((t) => t.id === prefs.tone) ? prefs.tone : SOUND_DEFAULTS.tone;
  const volume = prefs.volume >= 10 && prefs.volume <= 100 ? prefs.volume : SOUND_DEFAULTS.volume;
  const toneLength = TONE_LENGTHS.some((l) => l.value === prefs.toneLength) ? prefs.toneLength : SOUND_DEFAULTS.toneLength;
  const [vol, setVol] = useState(volume);
  useEffect(() => { setVol(volume); }, [volume]);
  const savePrefs = (patch) => saveProfile({ prefs: { ...(profile?.prefs || {}), ...patch } });
  useEffect(() => { refreshData(); }, []);

  const saveEmails = async (list) => {
    setBusy(true);
    try {
      await store.updateGroupEmails(list);
      const a = await store.getAccess();
      setState({ access: a });
      setEmails(a.group?.emails || list);
      toast('Gruppe gespeichert');
    } catch (e) { toast(store.errorText(e)); } finally { setBusy(false); }
  };
  const addMail = () => {
    const m = newMail.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { toast('Bitte eine gültige E-Mail eingeben.'); return; }
    setNewMail('');
    saveEmails([...emails, m]);
  };
  // Profilbild: ohne Bild direkt die Fotoauswahl öffnen, sonst erst fragen (neues Foto oder entfernen)
  const pickPhoto = () => { if (fileRef.current) fileRef.current.click(); };
  const onAvatar = () => { if (profile?.photo) setPhotoMenu(true); else pickPhoto(); };
  const onFile = (e) => {
    const f = e.currentTarget.files && e.currentTarget.files[0];
    e.currentTarget.value = '';
    if (!f) return;
    if (f.type && !f.type.startsWith('image/')) { toast('Bitte ein Foto auswählen.'); return; }
    setCropFile(f);
  };
  const exportData = () => {
    const blob = new Blob([JSON.stringify({ exportiertAm: new Date().toISOString(), profil: profile, trainings: sessions, andererSport: sports }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `feni-sports-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <main class="screen">
      <TopBar onBack={back} title="Profil" />
      <div class="row mt-16">
        <button class="avatar-btn" aria-label={profile?.photo ? 'Profilbild ändern' : 'Profilbild hinzufügen'} onClick={onAvatar}>
          <Avatar name={profile?.name} photo={profile?.photo} me size="l" />
          <span class="avatar-badge" aria-hidden="true"><IconCamera size={14} color="#fff" /></span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" class="visually-hidden" tabIndex={-1} aria-hidden="true" onChange={onFile} />
        <div class="grow">
          {editName ? (
            <form class="row" onSubmit={async (e) => { e.preventDefault(); await saveProfile({ name: name.trim() || profile.name }); setEditName(false); }}>
              <label for="pf-name" class="visually-hidden">Name</label>
              <input id="pf-name" class="input" value={name} onInput={(e) => setName(e.currentTarget.value)} />
              <button class="btn small" type="submit">OK</button>
            </form>
          ) : (
            <>
              <p style={{ fontSize: '20px', fontWeight: 700 }}>{profile?.name}</p>
              <p class="small muted">{user?.email}</p>
            </>
          )}
        </div>
        {!editName && <button class="icon-btn" aria-label="Namen ändern" onClick={() => setEditName(true)}><IconEdit size={18} /></button>}
      </div>

      <section class="card mt-16" aria-label="Gruppe">
        <h2 class="h2">{access?.group?.name || 'Gruppe'}</h2>
        <p class="small muted">{members.length} {members.length === 1 ? 'Person' : 'Personen'} in der App{isAdmin ? ' · du bist Admin' : ''}</p>
        <ul class="divided mt-8">
          {members.map((m) => <li key={m.uid} class="row"><Avatar name={m.name} photo={m.photo} size="s" me={m.uid === user.uid} /><span class="grow">{firstName(m.name)}{m.uid === user.uid ? ' (du)' : ''}</span></li>)}
        </ul>
      </section>

      {isAdmin && (
        <section class="card mt-12" aria-label="Freigeschaltete E-Mails">
          <h2 class="h2">Freigeschaltete E-Mails</h2>
          <p class="small muted">Nur diese E-Mails können die App nutzen. Neue Leute registrieren sich mit genau dieser E-Mail.</p>
          <ul class="divided mt-8">
            {emails.map((m) => (
              <li key={m} class="row">
                <span class="grow" style={{ fontSize: '15px', wordBreak: 'break-all' }}>{m}</span>
                {m !== user.email && <button class="icon-btn plain" aria-label={`${m} entfernen`} disabled={busy} onClick={() => saveEmails(emails.filter((x) => x !== m))}><IconTrash size={18} color="var(--text-2)" /></button>}
              </li>
            ))}
          </ul>
          <form class="row mt-8" onSubmit={(e) => { e.preventDefault(); addMail(); }}>
            <label for="pf-mail" class="visually-hidden">E-Mail freischalten</label>
            <input id="pf-mail" class="input" type="email" inputMode="email" placeholder="name@beispiel.de" value={newMail} onInput={(e) => setNewMail(e.currentTarget.value)} />
            <button class="icon-btn" aria-label="E-Mail freischalten" type="submit" disabled={busy} style={{ background: 'var(--red)', borderColor: 'var(--red)' }}><IconPlus size={20} color="#fff" /></button>
          </form>
        </section>
      )}

      <section class="card mt-12" aria-label="Signalton">
        <div class="row">
          <div class="grow"><p style={{ fontWeight: 700 }}>Signalton</p><p class="small muted">Am Ende der Satzpause, beim Aufwärmen und Dehnen und im Zirkel</p></div>
          <Switch label="Signalton" checked={sound} onChange={(v) => savePrefs({ sound: v })} />
        </div>
        {sound && (
          <>
            <p class="label mt-16">Ton</p>
            <div class="chips mt-8" role="group" aria-label="Ton">
              {TONES.map((t) => (
                <button key={t.id} class="chip" aria-pressed={tone === t.id ? 'true' : 'false'}
                  onClick={() => { previewTone({ tone: t.id, volume, toneLength }); if (t.id !== tone) savePrefs({ tone: t.id }); }}>{t.label}</button>
              ))}
            </div>
            <div class="row mt-16"><p class="label grow">Lautstärke</p><span class="num" style={{ fontWeight: 700 }}>{vol} %</span></div>
            <input class="crop-zoom mt-8" type="range" min="10" max="100" step="10" value={vol} aria-label="Lautstärke"
              onInput={(e) => setVol(Number(e.currentTarget.value))}
              onChange={(e) => { const v = Number(e.currentTarget.value); previewTone({ tone, volume: v, toneLength }); if (v !== volume) savePrefs({ volume: v }); }} />
            <p class="label mt-16">Dauer</p>
            <div class="mt-8">
              <Segmented label="Dauer" options={TONE_LENGTHS.map((l) => ({ value: l.value, label: l.label }))} value={toneLength}
                onChange={(v) => { previewTone({ tone, volume, toneLength: v }); if (v !== toneLength) savePrefs({ toneLength: v }); }} />
            </div>
            <button class="btn secondary mt-16" onClick={() => previewTone({ tone, volume: vol, toneLength })}><IconPlay size={18} /> Probehören</button>
            <p class="small muted mt-8">Höchstens so laut, wie dein Handy eingestellt ist. Im Lautlos-Modus bleibt der Ton auf dem iPhone stumm, deine Musik läuft davon unabhängig. Auf Android vibriert das Handy zusätzlich.</p>
          </>
        )}
      </section>

      <button class="btn secondary mt-16" onClick={exportData}><IconDownload size={20} /> Backup herunterladen</button>
      <p class="small muted mt-4">Speichert alle deine Trainings als Datei, z. B. in iCloud Drive.</p>
      {mode === 'demo' ? (
        <button class="btn danger mt-16" onClick={() => setReset(true)}>Testdaten zurücksetzen</button>
      ) : (
        <button class="btn danger mt-16" onClick={() => store.signOut()}><IconLogout size={20} color="var(--red-text)" /> Abmelden</button>
      )}
      <p class="small muted center mt-24">FENI Sports {APP_VERSION}{mode === 'demo' ? ' · Testversion' : ''}</p>
      <Sheet open={photoMenu} onClose={() => setPhotoMenu(false)} title="Profilbild">
        <button class="btn secondary" onClick={() => { setPhotoMenu(false); pickPhoto(); }}><IconCamera size={20} /> Neues Foto wählen</button>
        <button class="btn danger mt-8" onClick={async () => { setPhotoMenu(false); await savePhoto(null); toast('Profilbild entfernt'); }}><IconTrash size={20} color="var(--red-text)" /> Foto entfernen</button>
      </Sheet>
      {cropFile && <PhotoCropper file={cropFile} onCancel={() => setCropFile(null)} onSave={async (url) => { await savePhoto(url); setCropFile(null); toast('Profilbild gespeichert'); }} />}
      <Confirm open={reset} onClose={() => setReset(false)} title="Testdaten zurücksetzen?" confirm="Zurücksetzen" text="Alle Eingaben in der Testversion werden gelöscht und die Beispieldaten neu angelegt."
        onConfirm={async () => { await store.resetDemo(); try { localStorage.removeItem(`feni.workout.${user.uid}`); } catch { /* egal */ } await enterApp(); toast('Testdaten zurückgesetzt'); }} />
    </main>
  );
}
