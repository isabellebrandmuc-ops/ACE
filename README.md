# Ace – der Lerncoach

Ace ist eine Web-App für Familien. Eltern legen ein Konto an und hinterlegen für jedes Kind Steckbrief, Stundenplan, Bücher und Lernschwerpunkte. Das Kind meldet sich auf dem eigenen Handy mit einem Code und einer PIN an, ohne E-Mail. Jeden Tag:

1. **Heftfotos:** Das Kind fotografiert Hefteinträge und Hausaufgabenheft. Ace erkennt Fächer, Themen, Hausaufgaben und Vokabeln. Die Fotos werden nicht gespeichert.
2. **Lernen mit Ace:** In einem Chat geht Ace den Stoff durch, erklärt ihn anschaulicher, stellt Übungen, prüft Hausaufgaben (ohne Lösungen vorzusagen), fragt Vokabeln ab und bereitet den nächsten Schultag vor. Das Kind kann sprechen statt tippen und sich Antworten vorlesen lassen.
3. **Karteikasten:** Vokabeln kommen nach 1, 2, 4, 7 und 14 Tagen wieder. Zu jeder Vokabel gibt es eine Merkhilfe nach der Schlüsselwort-Methode, selbst erfunden oder von Ace vorgeschlagen.
4. **Techniken:** Ein Werkzeugkasten mit 13 Lern- und Gedächtnistechniken (Selbst abfragen, Feynman, Schlüsselwort, Geschichte, Route, Zahlenbilder, Eselsbrücken, Mind-Map, gemischt üben, Spickzettel, Probe-Prüfung, Wiederholen mit Abstand, Fokus-Timer). Jede lässt sich mit einem Tipp direkt mit Ace ausprobieren.
5. **Fokus-Timer:** 25 Minuten Fokus und 5 Minuten Pause, oder „Nur 5 Minuten“ für Tage mit wenig Lust.
6. **Ferien und Feiertage:** Ace kennt die gesetzlichen Feiertage jedes Bundeslands (für jedes Jahr berechnet) und die Schulferien laut Kultusministerkonferenz. Ace plant Prüfungsvorbereitung nach Schultagen, weiß, wann der nächste Schultag ist, und schaltet an freien Tagen auf lockere Kurzeinheiten um.
7. **Lernmaterial im Chat:** Mit „Material-Foto“ fotografiert das Kind Buchseiten oder Arbeitsblätter; Ace fragt dann genau diesen Stoff ab (Prüfungstraining nach The Brain Academy).
8. **Elternbericht:** Nach jeder abgeschlossenen Sitzung eine kurze Zusammenfassung, dazu jeden Sonntag ein Wochenbericht pro Kind, im Elternbereich und per E-Mail.

So arbeitet Ace: Ace erkennt, ob es um Wissensstoff, Rechnen/Anwenden oder Sprachen geht, und wählt die passende Methode: Active Recall mit gemischten Fragen bei Wissensstoff, „erst selbst lösen, dann kleine Hinweise“ bei Mathe und Co., Selbstkorrektur, Text-Feedback und Sprechtraining bei Sprachen. Ein Thema gilt erst als geschafft, wenn das Kind es auch unter Prüfungsdruck erklären und anwenden könnte.

Die App lässt sich auf iPhone und Android wie eine App auf den Startbildschirm legen.

---

## Veröffentlichen in 4 Schritten (ca. 30 Minuten, kein Programmieren nötig)

Du brauchst drei kostenlose Konten: **GitHub**, **Supabase** (Datenbank) und **Vercel** (Hosting), dazu ein **Anthropic-Konto** für die KI (kostenpflichtig nach Verbrauch).

### 1. Code auf GitHub hochladen
1. Auf github.com ein Konto anlegen und oben rechts **New repository** wählen, Name z. B. `ace`, **Private** auswählen, anlegen.
2. Auf der leeren Repository-Seite **uploading an existing file** anklicken und den gesamten Inhalt dieses Ordners hineinziehen (nicht den Ordner `node_modules`, falls vorhanden). **Commit changes** drücken.

### 2. Datenbank bei Supabase anlegen
1. Auf supabase.com ein neues Projekt anlegen. **Region: Central EU (Frankfurt)** wählen (wichtig für den Datenschutz). Ein Datenbank-Passwort festlegen und notieren.
2. Im Projekt links **SQL Editor** öffnen, den kompletten Inhalt der Datei `schema.sql` hineinkopieren und **Run** drücken.
3. Oben **Connect** anklicken, unter **Transaction pooler** die Verbindungsadresse kopieren und `[YOUR-PASSWORD]` durch dein Passwort ersetzen. Das ist deine `DATABASE_URL`.

### 3. KI-Schlüssel bei Anthropic holen
1. Auf console.anthropic.com anmelden, unter **Billing** ein Guthaben aufladen (z. B. 20 €) und ein monatliches Limit setzen.
2. Unter **API Keys** einen Schlüssel erstellen und kopieren. Das ist dein `ANTHROPIC_API_KEY`.

### 4. Bei Vercel veröffentlichen
1. Auf vercel.com mit GitHub anmelden, **Add New → Project**, das Repository `ace` importieren.
2. Unter **Environment Variables** eintragen:
   - `DATABASE_URL`: aus Schritt 2
   - `ANTHROPIC_API_KEY`: aus Schritt 3
   - `SESSION_SECRET`: ein langer Zufallswert mit mindestens 32 Zeichen (z. B. ein Passwort-Generator mit 40 Zeichen)
3. **Deploy** drücken. Nach 1–2 Minuten bekommst du eine Adresse wie `ace-xyz.vercel.app`. Unter **Settings → Domains** kannst du später eine eigene Domain verbinden.
4. Unter **Settings → Functions** die Region **Frankfurt (fra1)** wählen.
5. Für „Passwort vergessen“: auf resend.com ein Konto anlegen, deine Domain verifizieren und einen API-Schlüssel erstellen. In Vercel zusätzlich `RESEND_API_KEY`, `MAIL_ABSENDER` (z. B. `Ace <hallo@deine-domain.de>`) und `APP_URL` (deine Adresse) eintragen und neu deployen.

6. Für den Wochenbericht: In Vercel `CRON_SECRET` mit einem langen Zufallswert eintragen. Die Datei `vercel.json` sorgt dafür, dass Vercel den Bericht jeden Sonntag um 17 Uhr (Winterzeit) bzw. 18 Uhr (Sommerzeit) erstellt und verschickt.

**Update von einer älteren Version:** (gilt für jede neue Version) Den kompletten Inhalt von `schema.sql` nochmal im Supabase SQL Editor ausführen. Bestehende Daten bleiben erhalten.

Fertig. Jetzt:
- **Eltern:** Adresse öffnen → **Ich bin Elternteil** → Konto anlegen → Kind hinzufügen → Steckbrief, Stundenplan, PIN.
- **Kind:** Adresse auf dem Handy öffnen → **Ich lerne mit Ace** → Code und PIN eingeben → im Browser-Menü **Zum Home-Bildschirm** wählen.

---

## Kosten (grobe Schätzung)
- Vercel und Supabase: im kostenlosen Tarif für den Anfang ausreichend.
- KI: Pro Kind und Lerntag (Fotos + ca. 15 Nachrichten) etwa 5–15 Cent mit dem Standardmodell. Günstiger geht es mit `ANTHROPIC_MODEL=claude-haiku-5-5` (dann etwas weniger gründlich). Preise vorher auf der Anthropic-Seite prüfen.

## Bevor andere Familien Ace nutzen
- **Datenschutz:** Die Seiten `/datenschutz` und `/impressum` sind Entwürfe. Bitte mit einer Fachperson fertigstellen. Mit Vercel, Supabase und Anthropic Auftragsverarbeitungsverträge (DPA) abschließen. Für Kinder gelten erhöhte Anforderungen (Art. 8 DSGVO, Einwilligung der Eltern ist im Registrierungsformular schon eingebaut).
- **Markenname:** „Ace“ beim DPMA/EUIPO auf Verwechslungsgefahr prüfen lassen.
- **Kostenbremse:** Pro Familie und Tag sind standardmäßig 120 Chat-Nachrichten, 12 Foto-Auswertungen und 10 Abschlüsse möglich. Anpassbar über `LIMIT_CHAT_PRO_TAG`, `LIMIT_FOTOS_PRO_TAG`, `LIMIT_ABSCHLUSS_PRO_TAG`. Zusätzlich in der Anthropic-Konsole ein Monatslimit setzen.
- **Noch nicht enthalten:** Ferien- und Feiertagskalender, Bezahlfunktion.
- **Wachstum:** Der Wochenbericht wird für alle Familien nacheinander erstellt. Ab einigen Hundert Familien sollte das auf eine Warteschlange umgestellt werden.

## Ferientermine aktualisieren
Die Schulferien stehen in `lib/kalender.js` und reichen derzeit bis zu den Sommerferien 2028. Jedes Jahr im Herbst die Termine des nächsten Schuljahrs von kmk.org (Service > Ferienregelung) ergänzen. Feiertage berechnet die App selbst.

## Ace anpassen
Wie Ace arbeitet, steht in `lib/ai.js` unter `COACH_REGELN` (Ablauf einer Sitzung, Prioritäten, Erklärstil, Grenzen). Pro Kind ergänzen die Eltern im Elternbereich Interessen, Motivation, Noten, Sitzungsdauer, Unterstützungsbedarf und Prüfungstermine.

## Für Entwickler
- Next.js (App Router, JavaScript), PostgreSQL über `postgres`, Anthropic SDK, Sitzungen als signierte Cookies (`jose`), Passwörter/PINs mit `bcryptjs`.
- Lokal: `.env.example` nach `.env.local` kopieren, `npm install`, `npm run db:setup`, `npm run dev`.
- Wichtige Dateien: `lib/ai.js` (Coach-Regeln und Prompts), `app/lernen/page.js` (Kinderansicht), `app/eltern/konto/page.js` (Elternbereich), `schema.sql` (Datenbank).
- Kinder-Login: 6-stelliger Code + 4–6-stellige PIN, nach 5 Fehlversuchen 15 Minuten Sperre.
