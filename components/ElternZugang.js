'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

/** Zweites Elternteil einladen: eigener Zugang zum selben Familienkonto. */
export default function ElternZugang() {
  const [konten, setKonten] = useState([]);
  const [link, setLink] = useState('');
  const [status, setStatus] = useState('');
  useEffect(() => { api('/api/eltern/einladung').then((r) => setKonten(r.konten)).catch(() => {}); }, []);
  async function einladen() {
    try { const r = await api('/api/eltern/einladung', {}); setLink(r.link); setStatus(''); } catch (e) { setStatus(e.message); }
  }
  async function kopieren() { try { await navigator.clipboard.writeText(link); setStatus('Link kopiert.'); } catch { setStatus('Bitte den Link markieren und kopieren.'); } }
  return (
    <div className="karte">
      <h2>Zugänge für Eltern</h2>
      <p className="hinweis">Beide Elternteile können sich mit eigener E-Mail und eigenem Passwort anmelden und sehen dasselbe.</p>
      {konten.length > 0 && <ul className="belohnungen">{konten.map((k) => <li key={k}><span>{k}</span></li>)}</ul>}
      {!link ? <button className="rand" onClick={einladen}>Weiteres Elternteil einladen</button> : (
        <>
          <p className="klein">Schick diesen Link per WhatsApp oder Mail. Er gilt 7 Tage und nur einmal.</p>
          <div className="zeile"><input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Einladungslink" /><button className="klein-btn" onClick={kopieren}>Kopieren</button></div>
        </>
      )}
      {status && <p className="status">{status}</p>}
    </div>
  );
}
