'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function PasswortVergessen() {
  const [email, setEmail] = useState('');
  const [fertig, setFertig] = useState(false);
  async function los(e) { e.preventDefault(); await api('/api/eltern/passwort-vergessen', { email }).catch(() => {}); setFertig(true); }
  return (
    <>
      <header className="kopf" style={{ paddingBottom: 14 }}><div className="kopf-in"><Link href="/" className="marke">Ace<span className="ml" aria-hidden="true"></span> <small>für Eltern</small></Link></div></header>
      <main className="haupt" style={{ maxWidth: 480 }}>
        <form className="karte" onSubmit={los}>
          <h2>Passwort vergessen</h2>
          {fertig ? <p>Wenn es ein Konto mit dieser E-Mail gibt, ist jetzt ein Link zum Zurücksetzen unterwegs. Schau auch im Spam-Ordner nach.</p> : (
            <>
              <p className="hinweis">Wir schicken dir einen Link, mit dem du ein neues Passwort festlegst.</p>
              <div className="feld"><label htmlFor="e">E-Mail</label><input id="e" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <button>Link schicken</button>
            </>
          )}
          <p style={{ marginTop: 14 }}><Link href="/eltern">Zurück zur Anmeldung</Link></p>
        </form>
      </main>
    </>
  );
}
