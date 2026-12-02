import Link from 'next/link';
export const metadata = { title: 'Impressum – Ace' };
export default function Impressum() {
  return (
    <main className="haupt" style={{ maxWidth: 720 }}>
      <p><Link href="/">← Zurück</Link></p>
      <div className="karte"><h2>Impressum</h2><p>Angaben gemäß § 5 DDG: Name, Anschrift, E-Mail des Betreibers hier eintragen.</p></div>
    </main>
  );
}
