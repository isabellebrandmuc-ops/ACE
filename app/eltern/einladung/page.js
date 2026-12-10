'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function Einladung() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [fehler, setFehler] = useState('');
  async function los(e) {
    e.preventDefault(); setFehler('');
    const token = new URLSearchParams(location.search).get('t') || '';
    try { await api('/api/eltern/einladung/annehmen', { token, email, passwort: pw }); location.href = '/eltern/konto'; } catch (err) { setFehler(err.message); }
  }
  return (
    <>
      <header className="kopf" style={{ paddingBottom: 14 }}><div className="kopf-in"><Link href="/" className="marke">Ace<span className="ml" aria-hidden="true"></span> <small>für Eltern</small></Link></div></header>
      <main className="haupt" style={{ maxWidth: 480 }}>
        <form className="karte" onSubmit={los}>
          <h2>Willkommen im Familienkonto</h2>
          <p className="hinweis">Du wurdest eingeladen, das Familienkonto mitzunutzen. Lege deinen eigenen Zugang an. Du siehst danach alles, was auch das andere Elternteil sieht.</p>
          <div className="feld"><label htmlFor="e">Deine E-Mail</label><input id="e" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="feld"><label htmlFor="p">Dein Passwort (mind. 8 Zeichen)</label><input id="p" type="password" autoComplete="new-password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          {fehler && <p className="fehler">{fehler}</p>}
          <button>Zugang anlegen</button>
        </form>
      </main>
    </>
  );
}
