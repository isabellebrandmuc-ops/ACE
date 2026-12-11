'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

const WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
function wann(bis, heute) {
  if (!bis) return { text: 'ohne Datum', art: '' };
  const d = new Date(bis + 'T12:00:00'), t = new Date(heute + 'T12:00:00');
  const tage = Math.round((d - t) / 86400000);
  const kurz = `${WT[d.getDay()]} ${bis.slice(8, 10)}.${bis.slice(5, 7)}.`;
  if (tage < 0) return { text: `überfällig (${kurz})`, art: 'rot' };
  if (tage === 0) return { text: 'heute fällig', art: 'rot' };
  if (tage === 1) return { text: `bis morgen (${kurz})`, art: 'gelb' };
  return { text: `bis ${kurz}`, art: '' };
}
const heuteIso = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

/**
 * Dauerhafte Hausaufgabenliste: Fach, Aufgabe, bis wann. Bleibt über die Tage bestehen, bis abgehakt.
 * Für das Kind zusätzlich der tägliche Check pro Fach von heute. Eltern: mit kindId.
 */
export default function HausaufgabenCheck({ kindId, onPlan, frei = false }) {
  const q = kindId ? `?kind=${kindId}` : '';
  const [d, setD] = useState(null);
  const [antworten, setAntworten] = useState(null);
  const [status, setStatus] = useState('');
  const [neu, setNeu] = useState({ fach: '', aufgabe: '', bis: '' });
  const [anderesFach, setAnderesFach] = useState(false);
  const [edit, setEdit] = useState(null);
  const [checkOffen, setCheckOffen] = useState(false);

  const uebernehmen = useCallback((r) => { setD(r); if (r.tagesplan) onPlan?.(r); }, [onPlan]);
  useEffect(() => { api(`/api/lernen/hausaufgaben${q}`).then(uebernehmen).catch((e) => setStatus(e.message)); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <div className="karte"><h2>Hausaufgaben</h2><p className="status">{status || 'Lädt …'}</p></div>;

  const heute = heuteIso();
  const naechste = (fach) => d.faecher.find((f) => f.fach === fach)?.naechste || '';
  const zeigeCheck = !kindId && !frei && d.heuteFaecher.length > 0 && (!d.check || checkOffen);
  const antw = antworten || [...new Set(d.heuteFaecher)].map((fach) => ({ fach, hat: null, aufgabe: '', bis: naechste(fach) }));
  const setze = (i, w) => setAntworten(antw.map((x, j) => (j === i ? { ...x, ...w } : x)));

  async function schick(body, methode) {
    try { setStatus(''); uebernehmen(await api(`/api/lernen/hausaufgaben${methode === 'DELETE' ? `${q ? q + '&' : '?'}id=${body}` : q}`, methode === 'DELETE' ? null : { ...body, kind: kindId }, methode)); return true; }
    catch (e) { setStatus(e.message); return false; }
  }
  async function checkSpeichern() {
    if (antw.some((x) => x.hat === null)) { setStatus('Bitte bei jedem Fach antworten.'); return; }
    if (antw.some((x) => x.hat && !x.aufgabe.trim())) { setStatus('Schreib kurz auf, was du auf hast.'); return; }
    if (await schick({ liste: antw })) { setAntworten(null); setCheckOffen(false); }
  }
  async function eintragen(e) {
    e.preventDefault();
    if (!neu.fach.trim()) { setStatus('Welches Fach?'); return; }
    if (await schick({ neu: { ...neu, bis: neu.bis || naechste(neu.fach) } })) { setNeu({ fach: '', aufgabe: '', bis: '' }); setAnderesFach(false); }
  }

  const offen = d.liste.filter((x) => !x.erledigt), fertig = d.liste.filter((x) => x.erledigt);
  return (
    <div className={`karte${zeigeCheck ? ' check-karte' : ''}`}>
      <div className="zeile" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>{kindId ? 'Hausaufgaben' : 'Meine Hausaufgaben'}</h2>
        {!kindId && d.check && !checkOffen && d.heuteFaecher.length > 0 && <button className="rand klein-btn" onClick={() => setCheckOffen(true)}>Check wiederholen</button>}
      </div>

      {zeigeCheck && (
        <div className="ha-check">
          <p className="hinweis"><b>Check nach der Schule:</b> Geh die Fächer von heute durch und schau ins Hausaufgabenheft. „Bis wann“ ist schon auf die nächste Stunde im Fach gesetzt.</p>
          {antw.map((x, i) => (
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
          <div className="zeile" style={{ marginTop: 10 }}><button onClick={checkSpeichern}>Fertig, weiter</button>{checkOffen && <button className="rand" onClick={() => { setCheckOffen(false); setAntworten(null); }}>Abbrechen</button>}</div>
        </div>
      )}

      {offen.length === 0 && fertig.length === 0 ? <p className="hinweis">{kindId ? 'Keine offenen Hausaufgaben eingetragen.' : 'Gerade keine offenen Hausaufgaben.'}</p> : (
        <ul className="plan ha-liste">
          {[...offen, ...fertig].map((x) => {
            const w = wann(x.bis, heute);
            if (edit?.id === x.id) return (
              <li key={x.id}><form className="ha-edit" onSubmit={async (e) => { e.preventDefault(); if (await schick({ id: x.id, aendern: edit })) setEdit(null); }}>
                <input value={edit.fach} onChange={(e) => setEdit({ ...edit, fach: e.target.value })} aria-label="Fach" placeholder="Fach" />
                <input value={edit.aufgabe} onChange={(e) => setEdit({ ...edit, aufgabe: e.target.value })} aria-label="Aufgabe" />
                <input type="date" value={edit.bis} onChange={(e) => setEdit({ ...edit, bis: e.target.value })} aria-label="Bis wann" />
                <span className="zeile"><button className="klein-btn">Speichern</button><button type="button" className="rand klein-btn" onClick={() => setEdit(null)}>Abbrechen</button></span>
              </form></li>
            );
            return (
              <li key={x.id} className={x.erledigt ? 'fertig' : ''}>
                <label><input type="checkbox" checked={x.erledigt} onChange={(e) => schick({ id: x.id, erledigt: e.target.checked })} aria-label={`${x.fach}: ${x.aufgabe}`} />
                  <span><b>{x.fach || 'Ohne Fach'}:</b> {x.aufgabe} {!x.erledigt && <span className={`frist ${w.art}`}>{w.text}</span>}</span></label>
                <span className="zeile ha-knoepfe">
                  <button className="rand klein-btn" aria-label="Ändern" onClick={() => setEdit({ id: x.id, fach: x.fach, aufgabe: x.aufgabe, bis: x.bis })}>Ändern</button>
                  <button className="x" aria-label="Löschen" onClick={() => { if (confirm('Diese Hausaufgabe löschen?')) schick(x.id, 'DELETE'); }}>✕</button>
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <form className="ha-neu" onSubmit={eintragen}>
        <h3 style={{ margin: '12px 0 6px', fontSize: 16 }}>Neue Hausaufgabe eintragen</h3>
        <div className="raster">
          <div><label className="klein" htmlFor="han-f">Fach</label>
            {anderesFach || !d.faecher.length
              ? <input id="han-f" value={neu.fach} onChange={(e) => setNeu({ ...neu, fach: e.target.value })} placeholder="Fach" />
              : <select id="han-f" value={neu.fach} onChange={(e) => { if (e.target.value === '__anders') { setAnderesFach(true); setNeu({ ...neu, fach: '' }); } else setNeu({ ...neu, fach: e.target.value, bis: naechste(e.target.value) }); }}>
                  <option value="">Fach wählen</option>{d.faecher.map((f) => <option key={f.fach}>{f.fach}</option>)}<option value="__anders">Anderes Fach …</option>
                </select>}
          </div>
          <div><label className="klein" htmlFor="han-b">Bis wann?</label><input id="han-b" type="date" value={neu.bis} onChange={(e) => setNeu({ ...neu, bis: e.target.value })} /></div>
        </div>
        <label className="klein" htmlFor="han-a" style={{ marginTop: 6, display: 'block' }}>Was genau?</label>
        <div className="zeile"><input id="han-a" value={neu.aufgabe} onChange={(e) => setNeu({ ...neu, aufgabe: e.target.value })} placeholder="z. B. AH S. 12 Nr. 4, Vokabeln L17" style={{ flex: 1, minWidth: 160 }} /><button disabled={!neu.aufgabe.trim()}>Eintragen</button></div>
        {neu.fach && !neu.bis && <p className="klein">Kein Datum gewählt: Ace nimmt die nächste {neu.fach}-Stunde.</p>}
      </form>
      {status && <p className="status">{status}</p>}
    </div>
  );
}
