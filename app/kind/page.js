'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import AceFigur from '@/components/AceFigur';

export default function KindLogin() {
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [fehler, setFehler] = useState('');
  const [laedt, setLaedt] = useState(false);
  async function los(e) {
    e.preventDefault(); setFehler(''); setLaedt(true);
    try { await api('/api/kind/login', { code, pin }); location.href = '/lernen'; }
    catch (err) { setFehler(err.message); setLaedt(false); }
  }
  return (
    <>
      <header className="kopf" style={{ paddingBottom: 14 }}><div className="kopf-in"><Link href="/" className="marke">Ace<span className="ml" aria-hidden="true"></span></Link></div></header>
      <main className="haupt" style={{ maxWidth: 440 }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}><div style={{ width: 130 }}><AceFigur /></div></div>
        <form className="karte" onSubmit={los}>
          <h2>Los geht's</h2>
          <p className="hinweis">Deinen Code und deine PIN bekommst du von deinen Eltern.</p>
          <div className="feld"><label htmlFor="c">Code</label><input id="c" autoCapitalize="characters" autoComplete="username" required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} style={{ letterSpacing: 3, fontWeight: 800 }} /></div>
          <div className="feld"><label htmlFor="p">PIN</label><input id="p" type="password" inputMode="numeric" autoComplete="current-password" required value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} /></div>
          {fehler && <p className="fehler">{fehler}</p>}
          <button disabled={laedt} style={{ width: '100%' }}>Anmelden</button>
          <p className="klein" style={{ marginTop: 12 }}>Tipp: Leg Ace auf deinen Startbildschirm. Im Browser-Menü „Zum Home-Bildschirm“ wählen.</p>
        </form>
      </main>
    </>
  );
}
