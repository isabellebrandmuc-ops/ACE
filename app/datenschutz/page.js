import Link from 'next/link';
export const metadata = { title: 'Datenschutz – Ace' };
export default function Datenschutz() {
  return (
    <main className="haupt" style={{ maxWidth: 720 }}>
      <p><Link href="/">← Zurück</Link></p>
      <div className="karte">
        <h2>Datenschutzhinweise (Entwurf)</h2>
        <p className="fehler">Entwurf: Vor dem Start mit anderen Familien bitte von einer Fachperson für Datenschutz prüfen und vervollständigen lassen.</p>
        <h3>Verantwortlich</h3><p>Name, Anschrift, E-Mail des Betreibers eintragen.</p>
        <h3>Welche Daten</h3><p>E-Mail und Passwort (verschlüsselt gespeichert) der Eltern; Vorname, Klasse, Schule, Stundenplan, Bücher und Lernschwerpunkte des Kindes; Lerngespräche, Zusammenfassungen und Vokabeln. Heftfotos werden zur Auswertung an den KI-Anbieter übermittelt und von Ace nicht gespeichert.</p>
        <h3>Zweck und Rechtsgrundlage</h3><p>Lernunterstützung des Kindes auf Grundlage der Einwilligung der Erziehungsberechtigten (Art. 6 Abs. 1 lit. a, Art. 8 DSGVO).</p>
        <h3>Empfänger</h3><p>Hosting (z. B. Vercel), Datenbank (z. B. Supabase, Region Frankfurt) und KI-Verarbeitung (Anthropic). Mit allen Anbietern sind Auftragsverarbeitungsverträge abzuschließen; bei Übermittlungen in Drittländer gelten die dort beschriebenen Garantien.</p>
        <h3>Speicherdauer und Rechte</h3><p>Daten bleiben gespeichert, bis die Eltern das Kind oder das Konto löschen. Auskunft, Berichtigung, Löschung und Widerruf der Einwilligung sind jederzeit per E-Mail möglich.</p>
      </div>
    </main>
  );
}
