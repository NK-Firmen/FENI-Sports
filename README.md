# FENI Sports

Trainings-App für euer Studio: Pläne, Training eintragen, Pausentimer, Anleitungen mit Geräteeinstellungen, Fortschritt, Rekorde und Bestenliste. Die App läuft im Browser, lässt sich wie eine normale App auf den Home-Bildschirm legen und funktioniert auch ohne Netz.

- **GitHub Pages** stellt die App ins Internet (Ordner `docs/`).
- **Firebase** übernimmt Anmeldung und Datenbank.

Ohne eingetragene Firebase-Daten startet die App als Testversion mit Beispieldaten. Die Daten bleiben dann nur auf dem jeweiligen Gerät.

## Was im Ordner steckt

| Ordner / Datei | Wofür |
|---|---|
| `docs/` | Die fertige App. Genau diesen Ordner veröffentlicht GitHub Pages. |
| `docs/firebase-config.json` | Hier kommen deine Firebase-Daten rein (Schritt 1.4). |
| `firestore.rules` | Sicherheitsregeln: Nur freigeschaltete Personen sehen die Daten, jeder schreibt nur seine eigenen Trainings. |
| `src/` | Der Quellcode (Preact, Vite, Firebase). |

Du brauchst keine Programme auf dem PC. Alle Schritte gehen im Browser, zur Not auch am Handy.

## 1. Firebase einrichten (etwa 15 Minuten)

1. **Projekt anlegen:** <https://console.firebase.google.com> öffnen, mit deinem Google-Konto anmelden, **Projekt erstellen**, Name z. B. `feni-sports`. Google Analytics brauchst du nicht. Der kostenlose Spark-Tarif reicht, Zahlungsdaten sind nicht nötig.
2. **Anmeldung einschalten:** Links **Build → Authentication → Jetzt starten → E-Mail/Passwort** aktivieren und speichern.
3. **Datenbank anlegen:** Links **Build → Firestore Database → Datenbank erstellen**. Standort `europe-west3 (Frankfurt)`, Start im **Produktionsmodus**. Danach oben den Reiter **Regeln** öffnen, alles dort löschen, den kompletten Inhalt der Datei `firestore.rules` einfügen und **Veröffentlichen**.
4. **Web-App anlegen:** In der Projektübersicht auf das Web-Symbol `</>` tippen, Name `FENI Sports`, registrieren. Firebase zeigt einen Block `const firebaseConfig = { ... }`. Diese Werte kommen in `docs/firebase-config.json`. Am einfachsten schickst du sie an Claude, dann werden sie fest eingebaut. Die Werte sind nicht geheim, sie stecken in jeder Web-App. Geschützt werden eure Daten durch die Sicherheitsregeln.

## 2. GitHub einrichten (etwa 10 Minuten)

1. Kostenloses Konto auf <https://github.com> anlegen.
2. Oben rechts **+ → New repository**, Name `feni-sports`, Sichtbarkeit **Public**, ohne weitere Häkchen erstellen. Im kostenlosen Tarif muss das Repository öffentlich sein. Dann ist der Code sichtbar, eure Trainingsdaten nicht.
3. **GitHub mit Claude verbinden** (in den Einstellungen von claude.ai) und Claude den Namen des Repositorys schicken. Claude lädt die App dann hoch.

   Ohne Verbindung geht es auch von Hand: Paket entpacken, im Repository **Add file → Upload files** wählen und den gesamten Inhalt des entpackten Ordners hineinziehen, dann **Commit changes**.

4. Im Repository **Settings → Pages**: bei **Source** „Deploy from a branch“, Branch `main`, Ordner `/docs`, **Save**. Nach ein, zwei Minuten steht dort die Adresse, z. B. `https://deinname.github.io/feni-sports/`.

## 3. Adresse in Firebase erlauben
In Firebase unter **Authentication → Einstellungen → Autorisierte Domains → Domain hinzufügen** `deinname.github.io` eintragen (ohne `https://` und ohne `/feni-sports`).

## 4. Aufs Handy holen
- **iPhone:** Adresse in Safari öffnen → Teilen → **Zum Home-Bildschirm**.
- **Android:** Adresse in Chrome öffnen → Menü → **App installieren**.

Melde dich einmal in der installierten App selbst an, nicht im Browser.

## 5. Gruppe einrichten
1. **Du zuerst:** Konto erstellen, den Link in der Bestätigungs-E-Mail antippen (auch im Spam-Ordner schauen), dann **Gruppe anlegen**. Du bist damit Admin.
2. **Profil → Freigeschaltete E-Mails:** die E-Mails deiner Trainingspartner eintragen.
3. Die anderen öffnen die Adresse, legen die App auf den Home-Bildschirm und erstellen ein Konto mit genau dieser E-Mail.

## Updates
Mit verbundenem GitHub spielt Claude neue Versionen direkt ins Repository ein. Nach ein, zwei Minuten sind sie online, offene Apps zeigen dann „Neue Version da“. Von Hand: den neuen Ordner `docs` hochladen und dabei deine `firebase-config.json` behalten.

## Gut zu wissen
- **Ohne Netz:** Trainings werden auf dem Handy gespeichert und automatisch übertragen, sobald wieder Empfang da ist. Die App startet auch im Funkloch.
- **Gewichtsschritte:** Langhantel und SZ-Stange 2 kg, Kurzhanteln 2,5 kg, Maschinen und Latzug vorerst 5 kg. Pro Übung lässt sich das unter **Anleitung → Deine Einstellungen** ändern.
- **Fotos der Geräte:** Sobald sie da sind, kommen sie in die Anleitungen.
- **Backup:** Unter **Profil → Backup herunterladen** lassen sich alle eigenen Trainings als Datei sichern, z. B. in iCloud Drive.
- **Kosten:** GitHub Pages und der Firebase-Tarif Spark sind kostenlos und reichen für eure Gruppe.

## Für Entwickler
```
npm install
npm run dev        # Entwicklungsserver
npm run build      # baut docs/ inklusive Service Worker
```
Lokal testen mit den Firebase-Emulatoren: `firebase emulators:start --only auth,firestore --project demo-feni` und in `docs/firebase-config.json` zusätzlich `"emulator": "127.0.0.1"` eintragen. Die Sicherheitsregeln lassen sich auch per `firebase deploy --only firestore` hochladen (dafür in `.firebaserc` die Projekt-ID eintragen).
