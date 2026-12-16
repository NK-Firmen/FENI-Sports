// Datenschicht mit Firebase (Anmeldung + Firestore mit Offline-Speicher)
import { initializeApp } from 'firebase/app';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence,
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile,
  sendEmailVerification, sendPasswordResetEmail, signOut, reload, connectAuthEmulator
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache,
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, orderBy, limit,
  writeBatch, serverTimestamp, Timestamp, connectFirestoreEmulator
} from 'firebase/firestore';

const AUTH_ERRORS = {
  'auth/invalid-email': 'Die E-Mail-Adresse ist ungültig.',
  'auth/user-not-found': 'E-Mail oder Passwort stimmt nicht.',
  'auth/wrong-password': 'E-Mail oder Passwort stimmt nicht.',
  'auth/invalid-credential': 'E-Mail oder Passwort stimmt nicht.',
  'auth/invalid-login-credentials': 'E-Mail oder Passwort stimmt nicht.',
  'auth/email-already-in-use': 'Für diese E-Mail gibt es schon ein Konto. Melde dich an.',
  'auth/weak-password': 'Das Passwort braucht mindestens 6 Zeichen.',
  'auth/missing-password': 'Bitte gib ein Passwort ein.',
  'auth/too-many-requests': 'Zu viele Versuche. Bitte warte kurz.',
  'auth/network-request-failed': 'Keine Verbindung. Prüfe dein Internet.',
  'permission-denied': 'Dafür fehlt dir die Berechtigung.',
  unavailable: 'Gerade keine Verbindung. Die Daten werden später übertragen.'
};
export function errorText(err) {
  const code = err && (err.code || err.message);
  return AUTH_ERRORS[code] || 'Da ist etwas schiefgelaufen. Bitte versuch es noch einmal.';
}

const toUser = (u) => u && { uid: u.uid, email: (u.email || '').toLowerCase(), name: u.displayName || '', emailVerified: !!u.emailVerified };

export function createFirebaseStore(config, { onWriteError } = {}) {
  const { emulator, ...firebaseConfig } = config;
  const app = initializeApp(firebaseConfig);
  // Nur E-Mail und Passwort: ohne den Baustein für Google-Konten, der beim Start zusätzliche Dateien von Google lädt
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  auth.languageCode = 'de';
  let db;
  try {
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch (e) {
    db = initializeFirestore(app, { localCache: memoryLocalCache() });
  }
  if (emulator) {
    connectAuthEmulator(auth, `http://${emulator}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, emulator, 8080);
  }

  // Schreiben wartet nicht auf den Server: offline landet alles im Speicher auf dem Handy und wird später übertragen.
  function fire(promise) {
    promise.catch((err) => onWriteError && onWriteError(err));
    return Promise.race([promise, new Promise((r) => setTimeout(r, 1500))]);
  }
  const me = () => auth.currentUser;
  // Beim Start mit dem gespeicherten Stand ist die Anmeldung noch nicht fertig geprüft: bis dahin gilt der zuletzt angemeldete Nutzer
  let assumedUid = null;
  const myUid = () => auth.currentUser?.uid || assumedUid;
  const sessionsCol = (uid) => collection(db, 'users', uid, 'sessions');
  const withId = (d) => ({ id: d.id, ...d.data() });

  // Nur mit den Test-Emulatoren: zählt die gelesenen Dokumente, so wie Firebase sie berechnet (jede Abfrage mindestens 1)
  const reads = { docs: 0, queries: 0 };
  if (emulator && typeof window !== 'undefined') window.__feniReads = reads;
  const gets = async (q) => {
    const snap = await getDocs(q);
    if (!snap.metadata.fromCache) { reads.queries += 1; reads.docs += Math.max(1, snap.size); }
    return snap;
  };
  const get1 = async (ref) => {
    const snap = await getDoc(ref);
    if (!snap.metadata.fromCache) { reads.queries += 1; reads.docs += 1; }
    return snap;
  };

  // Trainings tragen die Zeit ihrer letzten Änderung (vom Server, nicht von der Uhr des Handys).
  // Danach wird beim Nachladen gefragt; gelöschte Einträge bleiben als „gelöscht“ markiert, damit alle Handys davon erfahren.
  const sessionOf = (d) => {
    const data = d.data();
    const t = data.updatedAt;
    return { id: d.id, ...data, updatedAt: t && typeof t.toMillis === 'function' ? t.toMillis() : null };
  };
  // Stand fürs Nachladen: späteste Änderungszeit, genau auf die Nanosekunde
  const laterMark = (a, b) => (!a ? b : !b ? a : (b.s > a.s || (b.s === a.s && b.n > a.n)) ? b : a);
  const markOf = (docs, start) => docs.reduce((m, d) => {
    const t = d.get('updatedAt');
    return t && typeof t.toMillis === 'function' ? laterMark(m, { s: t.seconds, n: t.nanoseconds }) : m;
  }, start);

  return {
    mode: 'firebase',
    errorText,

    onAuth(cb) { return onAuthStateChanged(auth, (u) => cb(toUser(u))); },
    assumeUser(uid) { assumedUid = uid; },
    async signIn(email, password) { await signInWithEmailAndPassword(auth, email.trim(), password); },
    async signUp(name, email, password) {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await sendEmailVerification(cred.user);
      return toUser(auth.currentUser);
    },
    async resendVerification() { if (me()) await sendEmailVerification(me()); },
    async refreshUser() {
      if (!me()) return null;
      await reload(me());
      await me().getIdToken(true);
      return toUser(auth.currentUser);
    },
    async resetPassword(email) { await sendPasswordResetEmail(auth, email.trim()); },
    async signOut() { await signOut(auth); },

    // Zugang: Gibt es schon eine Gruppe? Ist die eigene E-Mail freigeschaltet?
    async getAccess() {
      const readGroup = () => get1(doc(db, 'config', 'group')).then((g) => ({ g }), (err) => ({ err }));
      const [meta, first] = await Promise.all([get1(doc(db, 'config', 'meta')), readGroup()]);
      if (!meta.exists()) return { status: 'setup' };
      let res = first;
      if (res.err && res.err.code === 'permission-denied' && me()) {
        // Nach dem Bestätigen der E-Mail kann die Anmeldung noch den alten Stand haben: frisch holen und noch einmal prüfen
        try { await me().getIdToken(true); res = await readGroup(); } catch { /* ohne Netz bleibt es beim ersten Ergebnis */ }
      }
      if (res.err) {
        if (res.err.code === 'permission-denied') return { status: 'denied' };
        throw res.err;
      }
      const group = res.g.data();
      const email = (me().email || '').toLowerCase();
      return { status: 'member', group, isAdmin: (group.admins || []).includes(email) };
    },
    async createGroup(name) {
      const email = (me().email || '').toLowerCase();
      const batch = writeBatch(db);
      batch.set(doc(db, 'config', 'group'), { name: name || 'FENI Sports', emails: [email], admins: [email], createdAt: serverTimestamp() });
      batch.set(doc(db, 'config', 'meta'), { createdAt: serverTimestamp() });
      await batch.commit();
    },
    async updateGroupEmails(emails) {
      await updateDoc(doc(db, 'config', 'group'), { emails: [...new Set(emails.map((x) => x.trim().toLowerCase()).filter(Boolean))] });
    },

    async loadProfile() {
      const u = me();
      const ref = doc(db, 'users', u.uid);
      const snap = await get1(ref);
      if (snap.exists()) return { uid: u.uid, ...snap.data() };
      const fresh = { name: u.displayName || u.email.split('@')[0], email: (u.email || '').toLowerCase(), createdAt: Date.now(), currentPlan: null, geraete: {}, bests: {}, prefs: { sound: true } };
      await setDoc(ref, fresh);
      return { uid: u.uid, ...fresh };
    },
    saveProfile(patch) { return fire(setDoc(doc(db, 'users', myUid()), patch, { merge: true })); },
    async listMembers() {
      const snap = await gets(collection(db, 'users'));
      return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
    },

    async listMySessions(sinceTs) { return this.listSessionsOf(myUid(), sinceTs); },
    async listSessionsOf(uid, sinceTs) {
      const q = query(sessionsCol(uid), where('startedAt', '>=', sinceTs), orderBy('startedAt', 'desc'), limit(1000));
      const snap = await gets(q);
      return snap.docs.map(sessionOf).filter((s) => !s.deleted);
    },
    // Trainings einer Person holen. Mit Stand (mark): nur was seitdem neu, geändert oder gelöscht ist.
    // Ohne Stand oder bei sehr vielen Änderungen: alles ab „since“. Ohne Netz: offline, dann bleibt alles, wie es ist.
    async syncSessions(uid, { since, mark = null, max = 300 }) {
      const col = sessionsCol(uid);
      if (mark) {
        const snap = await gets(query(col, where('updatedAt', '>', new Timestamp(mark.s, mark.n)), orderBy('updatedAt'), limit(max)));
        if (snap.metadata.fromCache) return { offline: true };
        if (snap.size < max) return { full: false, items: snap.docs.map(sessionOf), mark: markOf(snap.docs, mark) };
      }
      const snap = await gets(query(col, where('startedAt', '>=', since), orderBy('startedAt', 'desc'), limit(1000)));
      if (snap.metadata.fromCache) return { offline: true, items: snap.docs.map(sessionOf) };
      return { full: true, items: snap.docs.map(sessionOf), mark: markOf(snap.docs, { s: 0, n: 0 }) };
    },
    // Von dieser Person für dich erfasste Trainings (Partner-Modus), auch ältere. Ohne Netz: null
    async listHandoversFor(uid, forUid) {
      const snap = await gets(query(sessionsCol(uid), where('forUid', '==', forUid), limit(300)));
      if (snap.metadata.fromCache) return null;
      return snap.docs.map(sessionOf).filter((s) => !s.deleted && s.kind === 'partner');
    },
    saveSession(session) {
      const { id, ...data } = session;
      return fire(setDoc(doc(db, 'users', myUid(), 'sessions', id), { ...data, updatedAt: serverTimestamp() }));
    },
    // Nicht entfernen, sondern als gelöscht markieren: so bekommen es auch die anderen Handys beim Nachladen mit
    deleteSession(id) { return fire(setDoc(doc(db, 'users', myUid(), 'sessions', id), { deleted: true, updatedAt: serverTimestamp() }, { merge: true })); },

    async listPlans() {
      const uidMe = myUid();
      const [shared, own] = await Promise.all([
        gets(query(collection(db, 'plans'), where('visibility', '==', 'all'))),
        gets(query(collection(db, 'plans'), where('ownerUid', '==', uidMe)))
      ]);
      const map = new Map();
      [...shared.docs, ...own.docs].forEach((d) => map.set(d.id, withId(d)));
      return [...map.values()];
    },
    savePlan(plan) {
      const { id, ...data } = plan;
      return fire(setDoc(doc(db, 'plans', id), { ...data, ownerUid: myUid(), updatedAt: Date.now() }));
    },
    deletePlan(id) { return fire(deleteDoc(doc(db, 'plans', id))); },
    // Nur für dich selbst (z. B. Körpermaße): users/{uid}/private/{name}
    async loadPrivate(name) {
      const snap = await get1(doc(db, 'users', myUid(), 'private', name));
      return snap.exists() ? snap.data() : null;
    },
    async savePrivate(name, data) { await setDoc(doc(db, 'users', myUid(), 'private', name), data); }
  };
}
