'use client';
import { useState } from 'react';
import { api } from '@/lib/api';

const ERG = { geschafft: 'Geschafft', teilweise: 'Teilweise', nicht: 'Nicht geschafft' };

/** Wochenziel, das das Kind selbst setzt, mit Bilanz am Wochenende. */
export function Wochenziel({ d }) {
  const [ziel, setZiel] = useState(d.wochenziel);
  const [alt, setAlt] = useState(d.letztesWochenziel);
  const [text, setText] = useState('');
  const [bearbeiten, setBearbeiten] = useState(false);
  const [notiz, setNotiz] = useState('');
  const [status, setStatus] = useState('');
  const altOffen = alt && !alt.bilanz && !ziel; // letzte Woche noch ohne Bilanz
  async function setzen(e) {
    e.preventDefault();
    try { const r = await api('/api/lernen/wochenziel', { ziel: text }); setZiel(r.wochenziel); setBearbeiten(false); setStatus(''); } catch (x) { setStatus(x.message); }
  }
  async function bilanz(ergebnis, woche) {
    try {
      const r = await api('/api/lernen/wochenziel', { woche, bilanz: { ergebnis, notiz } });
      if (woche === alt?.woche) setAlt(r.wochenziel); else setZiel(r.wochenziel);
      setNotiz('');
    } catch (x) { setStatus(x.message); }
  }
  const Bilanz = ({ z }) => (
    <div style={{ marginTop: 8 }}>
      <p className="hinweis" style={{ margin: '0 0 6px' }}>Hast du dein Ziel geschafft? Sei ehrlich zu dir, das hilft am meisten.</p>
      <input value={notiz} onChange={(e) => setNotiz(e.target.value)} placeholder="Was hat geholfen, was war schwer? (optional)" />
      <div className="zeile" style={{ marginTop: 6 }}>{Object.entries(ERG).map(([k, l]) => <button key={k} className={k === 'geschafft' ? '' : 'rand'} onClick={() => bilanz(k, z.woche)}>{l}</button>)}</div>
    </div>
  );
  return (
    <div className="karte">
      <div className="zeile" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>Mein Wochenziel</h2>
        {d.serie > 0 && <span className="chip gelb" title="Lerntage am Stück">{d.serie} {d.serie === 1 ? 'Tag' : 'Tage'} am Stück</span>}
      </div>
      {altOffen && (
        <div className="fach"><h3>Letzte Woche: {alt.ziel}</h3><Bilanz z={alt} /></div>
      )}
      {ziel && !bearbeiten ? (
        <>
          <p className="wochenziel">{ziel.ziel}</p>
          {ziel.bilanz ? <p className="hinweis">Bilanz: <b>{ERG[ziel.bilanz.ergebnis]}</b>{ziel.bilanz.notiz ? ` · ${ziel.bilanz.notiz}` : ''}</p>
            : d.bilanzZeit ? <Bilanz z={ziel} /> : null}
          <button className="rand klein-btn" onClick={() => { setText(ziel.ziel); setBearbeiten(true); }}>Ändern</button>
        </>
      ) : (
        <form onSubmit={setzen}>
          <p className="hinweis">Was willst du diese Woche schaffen? Konkret und machbar, z. B. „Jeden Tag Vokabeln und Mathe-Hausaufgaben ohne Hilfe“.</p>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Mein Ziel diese Woche …" />
          <div className="zeile" style={{ marginTop: 6 }}><button disabled={!text.trim()}>Ziel festlegen</button>{bearbeiten && <button type="button" className="rand" onClick={() => setBearbeiten(false)}>Abbrechen</button>}</div>
        </form>
      )}
      {d.serie === 0 && !ziel && <p className="klein">Jeder abgeschlossene Lerntag verlängert deine Serie. Wochenenden und Ferien unterbrechen sie nicht.</p>}
      {status && <p className="status">{status}</p>}
    </div>
  );
}

/** „Wo sind wir gerade?“ – das Kind stellt das aktuelle Kapitel ein. */
export function WoSindWir({ buecher }) {
  const [liste, setListe] = useState(buecher || []);
  const [gespeichert, setGespeichert] = useState('');
  if (!liste.length) return null;
  async function setzen(id, aktuell) {
    setListe((l) => l.map((b) => (b.id === id ? { ...b, aktuell } : b)));
    try { await api('/api/lernen/buch', { id, aktuell }); setGespeichert(id); setTimeout(() => setGespeichert(''), 1500); } catch {}
  }
  return (
    <div className="karte">
      <h2>Wo sind wir gerade?</h2>
      <p className="hinweis">Stell ein, bei welchem Kapitel ihr in der Schule seid. Dann weiß Ace, was als Nächstes kommt.</p>
      {liste.map((b) => (
        <div key={b.id} className="buchzeile">
          <label><b>{b.fach || b.titel}</b>{b.fach && b.titel ? <span className="klein"> · {b.titel}</span> : null}</label>
          {b.kapitel.length ? (
            <select value={b.aktuell} onChange={(e) => setzen(b.id, e.target.value)}>
              <option value="">bitte wählen</option>
              {b.kapitel.map((k, i) => <option key={i} value={k}>{k}</option>)}
            </select>
          ) : <input defaultValue={b.aktuell} placeholder="z. B. Kapitel 3 Brüche" onBlur={(e) => e.target.value !== b.aktuell && setzen(b.id, e.target.value)} />}
          {gespeichert === b.id && <span className="klein">gespeichert</span>}
        </div>
      ))}
    </div>
  );
}

const AMP = [['gruen', 'Sitzt'], ['gelb', 'Wackelt'], ['rot', 'Unklar']];

/** Selbsteinschätzung vor dem Abschluss: Ampel pro Fach und Vorsatz für morgen. */
export function Reflexion({ faecher, onFertig, abbrechen, beschaeftigt }) {
  const [ampel, setAmpel] = useState({});
  const [vorsatz, setVorsatz] = useState('');
  let liste = [...new Set(faecher.filter(Boolean))].slice(0, 8);
  if (!liste.length) liste = ['Heute insgesamt'];
  return (
    <div className="reflexion">
      <h3>Bevor wir abschließen: Wie sicher fühlst du dich?</h3>
      {liste.map((f) => (
        <div key={f} className="ampelzeile">
          <span>{f}</span>
          <div className="ampel">{AMP.map(([k, l]) => <button key={k} type="button" className={`amp ${k}${ampel[f] === k ? ' an' : ''}`} aria-pressed={ampel[f] === k} onClick={() => setAmpel((a) => ({ ...a, [f]: k }))}>{l}</button>)}</div>
        </div>
      ))}
      <label className="klein" htmlFor="vorsatz">Was machst du morgen anders oder als Erstes?</label>
      <input id="vorsatz" value={vorsatz} onChange={(e) => setVorsatz(e.target.value)} maxLength={300} placeholder="z. B. Erst Vokabeln, dann Mathe. Handy in die Küche." />
      <div className="zeile" style={{ marginTop: 8 }}>
        <button disabled={beschaeftigt} onClick={() => onFertig({ ampel, vorsatz })}>Abschließen</button>
        <button className="rand" onClick={abbrechen}>Zurück</button>
      </div>
    </div>
  );
}
