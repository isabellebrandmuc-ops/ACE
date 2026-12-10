'use client';
import { useState } from 'react';
import { api } from '@/lib/api';

/** Nach der Schule: jedes Fach von heute durchgehen und Hausaufgaben abfragen. Danach: abhaken. */
export default function HausaufgabenCheck({ faecher = [], start, naechster, onPlan }) {
  const liste0 = [...new Set(faecher.filter(Boolean))];
  const [ha, setHa] = useState(start);
  const [antworten, setAntworten] = useState(() => liste0.map((fach) => ({ fach, hat: null, aufgabe: '', bis: naechster || '' })));
  const [status, setStatus] = useState('');
  const [bearbeiten, setBearbeiten] = useState(false);
  const [anderes, setAnderes] = useState('');
  if (!liste0.length && !ha) return null;
  const setze = (i, w) => setAntworten((a) => a.map((x, j) => (j === i ? { ...x, ...w } : x)));
  async function speichern() {
    if (antworten.some((x) => x.hat === null)) { setStatus('Bitte bei jedem Fach antworten.'); return; }
    if (antworten.some((x) => x.hat && !x.aufgabe.trim())) { setStatus('Schreib kurz auf, was du auf hast.'); return; }
    try { const r = await api('/api/lernen/hausaufgaben', { liste: antworten }); setHa(r.hausaufgaben); onPlan?.(r); setStatus(''); setBearbeiten(false); } catch (e) { setStatus(e.message); }
  }
  async function abhaken(i, wert) {
    try { const r = await api('/api/lernen/hausaufgaben', { erledigt: { [i]: wert } }); setHa(r.hausaufgaben); onPlan?.(r); } catch (e) { setStatus(e.message); }
  }
  const offen = (ha?.liste || []).map((x, i) => ({ ...x, i })).filter((x) => x.hat);
  if (ha && !bearbeiten) return (
    <div className="karte">
      <div className="zeile" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>Meine Hausaufgaben</h2>
        <button className="rand klein-btn" onClick={() => { setAntworten(ha.liste.length ? ha.liste : antworten); setBearbeiten(true); }}>Ändern</button>
      </div>
      {offen.length === 0 ? <p className="hinweis">Heute keine Hausaufgaben. Weiter mit Wiederholen und Vokabeln.</p> : (
        <ul className="plan">{offen.map((x) => (
          <li key={x.i} className={x.erledigt ? 'fertig' : ''}>
            <label><input type="checkbox" checked={!!x.erledigt} onChange={(e) => abhaken(x.i, e.target.checked)} />
              <span><b>{x.fach}:</b> {x.aufgabe}{x.bis ? <span className="klein"> · bis {x.bis.split('-').reverse().slice(0, 2).join('.')}.</span> : null}</span></label>
          </li>))}</ul>
      )}
      {status && <p className="status">{status}</p>}
    </div>
  );
  return (
    <div className="karte check-karte">
      <h2><span className="nr">0</span>Hausaufgaben-Check</h2>
      <p className="hinweis">Geh deine Fächer von heute durch: Was hast du auf? Schau dafür ins Hausaufgabenheft.</p>
      {antworten.map((x, i) => (
        <div key={x.fach + i} className="ha-fach">
          <div className="zeile" style={{ justifyContent: 'space-between' }}>
            <b>{x.fach}</b>
            <div className="ampel">
              <button type="button" className={`amp gruen${x.hat === false ? ' an' : ''}`} onClick={() => setze(i, { hat: false })}>Nichts auf</button>
              <button type="button" className={`amp gelb${x.hat === true ? ' an' : ''}`} onClick={() => setze(i, { hat: true })}>Habe was auf</button>
            </div>
          </div>
          {x.hat && (
            <div className="raster" style={{ marginTop: 6 }}>
              <div><label className="klein" htmlFor={`ha-${i}`}>Was genau?</label><input id={`ha-${i}`} value={x.aufgabe} onChange={(e) => setze(i, { aufgabe: e.target.value })} placeholder="z. B. Buch S. 34 Nr. 2 und 3" /></div>
              <div><label className="klein" htmlFor={`bis-${i}`}>Bis wann?</label><input id={`bis-${i}`} type="date" value={x.bis} onChange={(e) => setze(i, { bis: e.target.value })} /></div>
            </div>
          )}
        </div>
      ))}
      <div className="zeile" style={{ marginTop: 8 }}>
        <input value={anderes} onChange={(e) => setAnderes(e.target.value)} placeholder="Anderes Fach" aria-label="Anderes Fach" style={{ maxWidth: 180 }} />
        <button type="button" className="rand klein-btn" disabled={!anderes.trim()} onClick={() => { setAntworten((a) => [...a, { fach: anderes.trim(), hat: true, aufgabe: '', bis: naechster || '' }]); setAnderes(''); }}>+ hinzufügen</button>
      </div>
      <div className="zeile" style={{ marginTop: 12 }}><button onClick={speichern}>Fertig, weiter</button>{bearbeiten && <button className="rand" onClick={() => setBearbeiten(false)}>Abbrechen</button>}</div>
      {status && <p className="status">{status}</p>}
    </div>
  );
}
