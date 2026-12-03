'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function PasswortNeu() {
  const [pw, setPw] = useState('');
  const [fehler, setFehler] = useState('');
  async function los(e) {
    e.preventDefault(); setFehler('');
    const token = new URLSearchParams(location.search).get('token') || '';
    try { await api('/api/eltern/passwort-neu', { token, passwort: pw }); location.href = '/eltern/konto'; } catch (err) { setFehler(err.message); }
  }
  return (
    <>
      <header className="kopf" style={{ paddingBottom: 14 }}><div className="kopf-in"><Link href="/" className="marke">Ace<span className="ml" aria-hidden="true"></span> <small>für Eltern</small></Link></div></header>
      <main className="haupt" style={{ maxWidth: 480 }}>
        <form className="karte" onSubmit={los}>
          <h2>Neues Passwort</h2>
          <div className="feld"><label htmlFor="p">Neues Passwort (mind. 8 Zeichen)</label><input id="p" type="password" autoComplete="new-password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          {fehler && <p className="fehler">{fehler} <Link href="/eltern/passwort-vergessen">Neuen Link anfordern</Link></p>}
          <button>Speichern und anmelden</button>
        </form>
      </main>
    </>
  );
}
