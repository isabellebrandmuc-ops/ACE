'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function ElternLogin() {
  const [modus, setModus] = useState('login');
  const [email, setEmail] = useState('');
  const [passwort, setPasswort] = useState('');
  const [ok, setOk] = useState(false);
  const [fehler, setFehler] = useState('');
  const [laedt, setLaedt] = useState(false);
  async function los(e) {
    e.preventDefault(); setFehler(''); setLaedt(true);
    try {
      await api(modus === 'login' ? '/api/eltern/login' : '/api/eltern/registrieren', { email, passwort, einwilligung: ok });
      location.href = '/eltern/konto';
    } catch (err) { setFehler(err.message); setLaedt(false); }
  }
  return (
    <>
      <header className="kopf" style={{ paddingBottom: 14 }}><div className="kopf-in"><Link href="/" className="marke">Ace<span className="ml" aria-hidden="true"></span> <small>für Eltern</small></Link></div></header>
      <main className="haupt" style={{ maxWidth: 480 }}>
        <form className="karte" onSubmit={los}>
          <h2>{modus === 'login' ? 'Anmelden' : 'Familienkonto anlegen'}</h2>
          <p className="hinweis">Eltern richten Ace ein. Kinder melden sich später mit Code und PIN an, ganz ohne E-Mail.</p>
          <div className="feld"><label htmlFor="e">E-Mail</label><input id="e" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="feld"><label htmlFor="p">Passwort (mind. 8 Zeichen)</label><input id="p" type="password" autoComplete={modus === 'login' ? 'current-password' : 'new-password'} required minLength={8} value={passwort} onChange={(e) => setPasswort(e.target.value)} /></div>
          {modus === 'neu' && (
            <label className="ha" style={{ fontWeight: 400 }}><span style={{ display: 'flex', gap: 10 }}>
              <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} style={{ width: 22, height: 22, flex: 'none' }} />
              <span>Ich bin erziehungsberechtigt und willige ein, dass die Angaben zu meinem Kind, seine Heftfotos und Lerngespräche zur Lernunterstützung verarbeitet werden. <Link href="/datenschutz">Datenschutzhinweise</Link></span>
            </span></label>
          )}
          {fehler && <p className="fehler">{fehler}</p>}
          <div className="zeile" style={{ marginTop: 12 }}>
            <button disabled={laedt || (modus === 'neu' && !ok)}>{modus === 'login' ? 'Anmelden' : 'Konto anlegen'}</button>
            <button type="button" className="rand" onClick={() => { setModus(modus === 'login' ? 'neu' : 'login'); setFehler(''); }}>{modus === 'login' ? 'Neues Konto' : 'Ich habe schon ein Konto'}</button>
          </div>
          {modus === 'login' && <p style={{ marginTop: 14 }}><Link href="/eltern/passwort-vergessen">Passwort vergessen?</Link></p>}
        </form>
      </main>
    </>
  );
}
