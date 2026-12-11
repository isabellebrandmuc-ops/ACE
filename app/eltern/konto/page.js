'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import TagAnsicht from '@/components/TagAnsicht';
import HausaufgabenCheck from '@/components/HausaufgabenCheck';
import { SchulKarte, BuecherKarte } from '@/components/ElternSchule';
import { STANDARD_REGELN } from '@/lib/vokabelregeln';
import Faecher from '@/components/Faecher';
import Noten from '@/components/Noten';
import Punkte from '@/components/Punkte';
import ElternZugang from '@/components/ElternZugang';
import { LAENDER, landCode, FERIEN, feiertage } from '@/lib/kalender';

const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
const FELDER = [
  ['alter', 'Alter'], ['klasse', 'Klasse'], ['schulart', 'Schulart'],
  ['ort', 'Ort'], ['schule', 'Schule'], ['sprachen', 'Fremdsprachen']
];
function heuteIso() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date()); }
function termine(land) {
  if (!land) return [];
  const h = heuteIso(), j = Number(h.slice(0, 4));
  const fe = (FERIEN[land] || []).filter(([, , b]) => b >= h).map(([name, von, bis]) => ({ name, von, bis }));
  const ft = [...feiertage(j, land), ...feiertage(j + 1, land)].filter((f) => f.tag >= h && !fe.some((x) => f.tag >= x.von && f.tag <= x.bis)).map((f) => ({ name: f.name, von: f.tag, bis: f.tag }));
  return [...fe, ...ft].sort((a, b) => a.von.localeCompare(b.von)).slice(0, 8);
}
const ARTEN = ['Schulaufgabe', 'Stegreifaufgabe (Ex)', 'Kurzarbeit', 'Test', 'Referat', 'Abfrage'];
const datum = (iso) => { const [y, m, d] = iso.split('-'); return `${d}.${m}.${y}`; };

export default function ElternKonto() {
  const [kinder, setKinder] = useState(null);
  const [aktiv, setAktiv] = useState(null);
  const [neuName, setNeuName] = useState('');
  const [fehler, setFehler] = useState('');
  const [mail, setMail] = useState(null);
  const [ansicht, setAnsicht] = useState('heute');
  useEffect(() => { api('/api/eltern/einstellungen').then((r) => setMail({ woche: r.wochenbericht_mail, tag: r.tagesupdate_mail })).catch(() => {}); }, []);
  async function mailUmschalten(feld, v) {
    const alt = mail; setMail({ ...mail, [feld]: v });
    await api('/api/eltern/einstellungen', feld === 'woche' ? { wochenbericht_mail: v } : { tagesupdate_mail: v }).catch(() => setMail(alt));
  }

  const laden = useCallback(async (waehle) => {
    try {
      const { kinder } = await api('/api/kinder');
      setKinder(kinder);
      setAktiv((a) => waehle || a || kinder[0]?.id || null);
    } catch (e) { if (e.status === 401) location.href = '/eltern'; else setFehler(e.message); }
  }, []);
  useEffect(() => { laden(); }, [laden]);

  async function anlegen(e) {
    e.preventDefault(); if (!neuName.trim()) return;
    try { const { id } = await api('/api/kinder', { name: neuName }); setNeuName(''); laden(id); } catch (err) { setFehler(err.message); }
  }
  async function abmelden() { await api('/api/abmelden', {}); location.href = '/'; }
  const kind = kinder?.find((k) => k.id === aktiv);

  return (
    <>
      <header className="kopf" style={{ paddingBottom: 14 }}>
        <div className="kopf-in"><Link href="/" className="marke">Ace<span className="ml" aria-hidden="true"></span> <small>Elternbereich</small></Link><button className="rand" style={{ color: 'inherit', borderColor: 'currentColor' }} onClick={abmelden}>Abmelden</button></div>
      </header>
      <main className="haupt">
        {fehler && <p className="fehler">{fehler}</p>}
        {kinder === null ? <p className="status">Lädt …</p> : (
          <>
            <div className="kinder">
              {kinder.map((k) => <button key={k.id} className={k.id === aktiv ? 'an' : 'rand'} onClick={() => setAktiv(k.id)}>{k.name}</button>)}
            </div>
            {(!kinder.length || ansicht === 'einrichten') && <form className="karte" onSubmit={anlegen}>
              <h2>{kinder.length ? 'Weiteres Kind hinzufügen' : 'Erstes Kind hinzufügen'}</h2>
              <div className="zeile"><input placeholder="Vorname" value={neuName} onChange={(e) => setNeuName(e.target.value)} style={{ maxWidth: 260 }} /><button>Hinzufügen</button></div>
            </form>}
            {kind && (
              <div className="kinder" style={{ marginBottom: 12 }}>
                <button className={ansicht === 'heute' ? 'an' : 'rand'} onClick={() => setAnsicht('heute')}>Was {kind.name} lernt</button>
                <button className={ansicht === 'noten' ? 'an' : 'rand'} onClick={() => setAnsicht('noten')}>Noten und Punkte</button>
                <button className={ansicht === 'einrichten' ? 'an' : 'rand'} onClick={() => setAnsicht('einrichten')}>Einrichten und Berichte</button>
              </div>
            )}
            {kind && ansicht === 'heute' && <HausaufgabenCheck key={'ha' + kind.id} kindId={kind.id} />}
            {kind && ansicht === 'heute' && <TagAnsicht key={kind.id} kind={kind} />}
            {kind && ansicht === 'noten' && <><Punkte key={'p' + kind.id} kindId={kind.id} kindName={kind.name} /><Noten key={'n' + kind.id} kindId={kind.id} /></>}
            {kind && ansicht === 'einrichten' && mail !== null && (
              <div className="karte">
                <h2>E-Mails an dich</h2>
                {[['tag', 'Tägliches Update', 'Jeden Abend um 19 Uhr: Fächer, Hausaufgaben, Zusammenfassung und anstehende Prüfungen.'], ['woche', 'Wochenbericht', 'Jeden Sonntagabend: Fortschritte, Baustellen und Tipps für die nächste Woche.']].map(([f, t, h]) => (
                  <label key={f} className="ha" style={{ display: 'block' }}><span style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <input type="checkbox" checked={!!mail[f]} onChange={(e) => mailUmschalten(f, e.target.checked)} style={{ width: 22, height: 22, flex: 'none' }} />
                    <span><b>{t}</b><br /><span className="klein">{h}</span></span>
                  </span></label>
                ))}
              </div>
            )}
            {kind && ansicht === 'einrichten' && <ElternZugang />}
            {kind && ansicht === 'einrichten' && <KindBearbeiten key={kind.id} kind={kind} neuLaden={() => laden()} weg={() => { setAktiv(null); laden(); }} />}
          </>
        )}
      </main>
    </>
  );
}

function KindBearbeiten({ kind, neuLaden, weg }) {
  const [name, setName] = useState(kind.name);
  const [p, setP] = useState(() => ({ ...kind.profil, pruefungen: kind.profil.pruefungen || [], plan: kind.profil.plan || Object.fromEntries(TAGE.map((t) => [t, Array(8).fill('')])) }));
  const [neuP, setNeuP] = useState({ datum: '', fach: '', art: 'Schulaufgabe', thema: '' });
  const [status, setStatus] = useState('');
  const [pin, setPin] = useState('');
  const [pinStatus, setPinStatus] = useState('');
  const [verlauf, setVerlauf] = useState(null);

  useEffect(() => { api(`/api/kinder/${kind.id}/verlauf`).then(setVerlauf).catch(() => setVerlauf({ tage: [] })); }, [kind.id]);
  const [berichte, setBerichte] = useState(null);
  const [bStatus, setBStatus] = useState('');
  const berichteLaden = useCallback(() => api(`/api/kinder/${kind.id}/wochenbericht`).then((r) => setBerichte(r.berichte)).catch(() => setBerichte([])), [kind.id]);
  useEffect(() => { berichteLaden(); }, [berichteLaden]);
  async function berichtJetzt() {
    setBStatus('Ace schreibt den Bericht …');
    try { await api(`/api/kinder/${kind.id}/wochenbericht`, {}); setBStatus(''); berichteLaden(); } catch (e) { setBStatus(e.message); }
  }
  const setze = (f, v) => { setP((x) => ({ ...x, [f]: v })); setStatus('Ungespeicherte Änderungen'); };
  // Sofort speichern (für Zeugnisse und Lehrer-Feedback, damit nichts verloren geht)
  const speichereFeld = async (f, v) => {
    const neu = { ...p, [f]: v }; setP(neu);
    await api(`/api/kinder/${kind.id}`, { name, profil: neu }, 'PUT'); neuLaden();
  };
  const setzePlan = (t, h, v) => { setP((x) => { const pl = { ...x.plan, [t]: [...(x.plan[t] || Array(8).fill(''))] }; pl[t][h] = v; return { ...x, plan: pl }; }); setStatus('Ungespeicherte Änderungen'); };

  async function speichern() {
    setStatus('Speichere …');
    try { await api(`/api/kinder/${kind.id}`, { name, profil: p }, 'PUT'); setStatus('Gespeichert.'); neuLaden(); } catch (e) { setStatus(e.message); }
  }
  async function pinSetzen(e) {
    e.preventDefault();
    try { await api(`/api/kinder/${kind.id}/pin`, { pin }); setPin(''); setPinStatus('PIN gespeichert.'); neuLaden(); } catch (err) { setPinStatus(err.message); }
  }
  const [loeschText, setLoeschText] = useState('');
  async function loeschen() {
    if (loeschText.trim() !== kind.name) return;
    await api(`/api/kinder/${kind.id}`, null, 'DELETE'); weg();
  }

  return (
    <>
      <div className="karte">
        <h2>Zugang für {kind.name}</h2>
        <p className="hinweis">{kind.name} öffnet Ace auf dem Handy, tippt diesen Code und die PIN ein. Danach bleibt das Handy 90 Tage angemeldet.</p>
        <div className="zeile" style={{ marginBottom: 12 }}><span className="code">{kind.login_code}</span>{!kind.hat_pin && <span className="fehler">Noch keine PIN festgelegt</span>}</div>
        <form className="zeile" onSubmit={pinSetzen}>
          <input type="password" inputMode="numeric" placeholder={kind.hat_pin ? 'Neue PIN (4–6 Ziffern)' : 'PIN festlegen (4–6 Ziffern)'} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} style={{ maxWidth: 240 }} />
          <button>PIN speichern</button><span className="status">{pinStatus}</span>
        </form>
      </div>

      <div className="karte">
        <h2>Steckbrief</h2>
        <p className="hinweis">Diese Angaben bekommt Ace in jeder Lernsitzung mit.</p>
        <div className="raster">
          <div><label htmlFor="n">Vorname</label><input id="n" value={name} onChange={(e) => { setName(e.target.value); setStatus('Ungespeicherte Änderungen'); }} /></div>
          <div><label htmlFor="bl">Bundesland</label><select id="bl" value={landCode(p.bundesland) || ''} onChange={(e) => setze('bundesland', LAENDER[e.target.value] || '')}><option value="">Bitte wählen</option>{Object.entries(LAENDER).map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></div>
          {FELDER.map(([f, l]) => <div key={f}><label htmlFor={f}>{l}</label><input id={f} value={p[f] || ''} onChange={(e) => setze(f, e.target.value)} /></div>)}
        </div>
      </div>

      <div className="karte">
        <h2>Nächste Ferien und Feiertage</h2>
        {!landCode(p.bundesland) ? <p className="klein">Bitte oben das Bundesland wählen.</p> : (
          <><p className="hinweis">Ace kennt diese Tage: Er plant Prüfungsvorbereitung nach Schultagen und schaltet in den Ferien auf lockere Kurzeinheiten um.</p>
          <table className="liste"><tbody>{termine(landCode(p.bundesland)).map((t, i) => <tr key={i}><td style={{ whiteSpace: 'nowrap' }}>{datum(t.von)}{t.bis !== t.von ? ` – ${datum(t.bis)}` : ''}</td><td>{t.name}</td></tr>)}</tbody></table>
          <p className="klein">Quelle: Kultusministerkonferenz. Bewegliche Ferientage legt jede Schule selbst fest.</p></>
        )}
      </div>

      <div className="karte">
        <h2>Stundenplan</h2>
        <p className="hinweis">Ein Fach pro Stunde, frei lassen wenn frei.</p>
        <div className="scroll"><table className="plan"><thead><tr><th></th>{TAGE.map((t) => <th key={t}>{t}</th>)}</tr></thead><tbody>
          {Array.from({ length: 8 }, (_, h) => (
            <tr key={h}><th>{h + 1}.</th>{TAGE.map((t) => <td key={t}><input aria-label={`${t} ${h + 1}. Stunde`} value={(p.plan[t] || [])[h] || ''} onChange={(e) => setzePlan(t, h, e.target.value)} /></td>)}</tr>
          ))}
        </tbody></table></div>
      </div>

      <BuecherKarte kindId={kind.id} />

      <Faecher kindId={kind.id} />

      <div className="karte">
        <h2>Schwerpunkte</h2>
        {p.buecher ? <div className="feld"><label htmlFor="b">Weitere Bücher und Lektüren (Notiz)</label><textarea id="b" value={p.buecher || ''} onChange={(e) => setze('buecher', e.target.value)} /></div> : null}
        <div className="feld"><label htmlFor="f">Lücken und Schwerpunkte</label><textarea id="f" value={p.fokus || ''} onChange={(e) => setze('fokus', e.target.value)} /></div>
        <div className="feld"><label htmlFor="h">Weitere Hinweise für Ace (Was überfordert? Worauf soll Ace achten?)</label><textarea id="h" value={p.hinweise || ''} onChange={(e) => setze('hinweise', e.target.value)} /></div>
      </div>
      <div className="karte">
        <h2>Was Ace noch wissen sollte</h2>
        <p className="hinweis">Je genauer, desto besser passt Ace Beispiele, Tempo und Ton an.</p>
        <div className="raster">
          <div className="feld"><label htmlFor="int">Interessen und Hobbys</label><textarea id="int" placeholder="z. B. Fußball, Minecraft, Basteln" value={p.interessen || ''} onChange={(e) => setze('interessen', e.target.value)} /></div>
          <div className="feld"><label htmlFor="mot">Was motiviert?</label><textarea id="mot" placeholder="z. B. Fortschritt sehen, kleine Challenges, Lob" value={p.motivation || ''} onChange={(e) => setze('motivation', e.target.value)} /></div>
          <div className="feld"><label htmlFor="st">Stärken</label><textarea id="st" placeholder="z. B. gutes Gedächtnis für Geschichten" value={p.staerken || ''} onChange={(e) => setze('staerken', e.target.value)} /></div>
          <div className="feld"><label htmlFor="no">Aktuelle Noten</label><textarea id="no" placeholder="z. B. Mathe 4, Englisch 3, Latein 4" value={p.noten || ''} onChange={(e) => setze('noten', e.target.value)} /></div>
        </div>
        <div className="raster">
          <div className="feld"><label htmlFor="vf">Täglich Vokabeln lernen in</label><input id="vf" placeholder="Englisch, Latein" value={p.vokabelfaecher || ''} onChange={(e) => setze('vokabelfaecher', e.target.value)} /></div>
          <div className="feld"><label htmlFor="da">Dauer einer Lernsitzung (Minuten)</label><input id="da" inputMode="numeric" placeholder="30" value={p.dauer || ''} onChange={(e) => setze('dauer', e.target.value.replace(/\D/g, '').slice(0, 3))} /></div>
          <div className="feld"><label htmlFor="fm">Fokuszeit am Stück (Minuten)</label><input id="fm" inputMode="numeric" placeholder={`leer = Alter × 2${parseInt(p.alter, 10) ? ` (${Math.max(10, Math.min(30, parseInt(p.alter, 10) * 2))})` : ''}`} value={p.fokusminuten || ''} onChange={(e) => setze('fokusminuten', e.target.value.replace(/\D/g, '').slice(0, 2))} /><span className="klein">Faustregel Alter × 2. Pass sie an, wenn dein Kind länger oder kürzer konzentriert bleibt.</span></div>
          <div className="feld"><label htmlFor="lz">Übliche Lernzeit</label><input id="lz" placeholder="z. B. nach dem Mittagessen, 15 Uhr" value={p.lernzeit || ''} onChange={(e) => setze('lernzeit', e.target.value)} /></div>
        </div>
        <div className="feld">
          <label htmlFor="vr">Worauf es beim Vokabellernen ankommt</label>
          <textarea id="vr" rows={4} placeholder={'Eine Zeile pro Fach, z. B.\nLatein: Bei Verben alle Stammformen (vertere, verto, verti, versum), bei Nomen Genitiv und Geschlecht (carmen, carminis, n.)'} value={p.vokabelregeln || ''} onChange={(e) => setze('vokabelregeln', e.target.value)} />
          <span className="klein">Ace fragt die Vokabeln nur als gewusst ab, wenn diese Formen stimmen, und übernimmt sie so aus den Heftfotos. Leer lassen = Standard: {Object.entries(STANDARD_REGELN).filter(([f]) => (p.vokabelfaecher || '').toLowerCase().includes(f.toLowerCase().slice(0, 3))).map(([f, r]) => `${f}: ${r}`).join(' ') || 'keine'}</span>
          {!p.vokabelregeln && <div><button type="button" className="rand klein-btn" style={{ marginTop: 6 }} onClick={() => setze('vokabelregeln', Object.entries(STANDARD_REGELN).filter(([f]) => (p.vokabelfaecher || 'Englisch, Latein').toLowerCase().includes(f.toLowerCase().slice(0, 3))).map(([f, r]) => `${f}: ${r}`).join('\n'))}>Standard übernehmen und anpassen</button></div>}
        </div>
        <div className="feld"><label htmlFor="un">Besondere Unterstützung (freiwillig)</label><textarea id="un" placeholder="z. B. Lese-Rechtschreib-Schwäche, braucht kurze Pausen" value={p.unterstuetzung || ''} onChange={(e) => setze('unterstuetzung', e.target.value)} /></div>
      </div>

      <SchulKarte kindId={kind.id} p={p} speichereFeld={speichereFeld} />

      <div className="karte">
        <h2>Prüfungen und Termine</h2>
        <p className="hinweis">Ace plant die Wiederholung rückwärts vom Termin und zeigt anstehende Prüfungen auf dem Handy an.</p>
        {p.pruefungen.length === 0 ? <p className="klein">Noch keine Termine.</p> : (
          <div className="scroll"><table className="liste"><tbody>{p.pruefungen.map((x, i) => (
            <tr key={i}><td>{datum(x.datum)}</td><td><b>{x.fach}</b></td><td>{x.art}</td><td>{x.thema}</td><td><button className="x" aria-label="Entfernen" onClick={() => { setP((y) => ({ ...y, pruefungen: y.pruefungen.filter((_, j) => j !== i) })); setStatus('Ungespeicherte Änderungen'); }}>✕</button></td></tr>
          ))}</tbody></table></div>
        )}
        <div className="raster" style={{ marginTop: 12 }}>
          <div><label htmlFor="pd">Datum</label><input id="pd" type="date" value={neuP.datum} onChange={(e) => setNeuP({ ...neuP, datum: e.target.value })} /></div>
          <div><label htmlFor="pf">Fach</label><input id="pf" placeholder="Mathe" value={neuP.fach} onChange={(e) => setNeuP({ ...neuP, fach: e.target.value })} /></div>
          <div><label htmlFor="pa">Art</label><select id="pa" value={neuP.art} onChange={(e) => setNeuP({ ...neuP, art: e.target.value })}>{ARTEN.map((a) => <option key={a}>{a}</option>)}</select></div>
          <div><label htmlFor="pt">Thema</label><input id="pt" placeholder="Bruchrechnung" value={neuP.thema} onChange={(e) => setNeuP({ ...neuP, thema: e.target.value })} /></div>
        </div>
        <div className="zeile" style={{ marginTop: 10 }}><button className="rand" disabled={!neuP.datum || !neuP.fach.trim()} onClick={() => { setP((y) => ({ ...y, pruefungen: [...y.pruefungen, neuP].sort((a, b) => a.datum.localeCompare(b.datum)) })); setNeuP({ ...neuP, fach: '', thema: '' }); setStatus('Ungespeicherte Änderungen – bitte speichern'); }}>Termin hinzufügen</button></div>
      </div>
      <div className="zeile speicherleiste"><button onClick={speichern}>Speichern</button><span className="status">{status}</span></div>

      <div className="karte">
        <h2>Wochenberichte</h2>
        <div className="zeile" style={{ marginBottom: 8 }}><button className="rand" onClick={berichtJetzt}>Bericht für diese Woche erstellen</button><span className="status">{bStatus}</span></div>
        {!berichte ? <p className="status">Lädt …</p> : berichte.length === 0 ? <p className="klein">Noch keine Berichte. Der erste kommt am Sonntagabend.</p> : berichte.map((b) => <Bericht key={b.woche} b={b.inhalt} gemailt={b.gemailt_am} />)}
      </div>

      <div className="karte">
        <h2>Verlauf</h2>
        {verlauf?.vokabeln && <p className="hinweis">{verlauf.vokabeln.alle} Vokabeln im Karteikasten, davon {verlauf.vokabeln.sicher} sicher gelernt.</p>}
        {!verlauf ? <p className="status">Lädt …</p> : verlauf.tage.length === 0 ? <p className="klein">Noch keine Lerntage.</p> : verlauf.tage.map((t) => (
          <div className="verlauf" key={t.tag}>
            <h3>{datum(t.tag)} {(t.abschluss?.faecher || t.analyse?.faecher?.map((f) => f.fach) || []).map((f, i) => <span key={i} className="chip" style={{ marginLeft: 4 }}>{f}</span>)}</h3>
            {t.abschluss ? (
              <><p style={{ margin: '4px 0' }}>{t.abschluss.elternhinweis || t.abschluss.zusammenfassung}</p><p className="klein">Gut: {t.abschluss.gut} · Üben: {t.abschluss.ueben}</p></>
            ) : <p className="klein">{t.nachrichten ? `${t.nachrichten} Nachrichten, Sitzung nicht abgeschlossen.` : 'Nur Fotos ausgewertet.'}</p>}
          </div>
        ))}
      </div>

      <div className="karte">
        <h2>{kind.name} entfernen</h2>
        <p className="hinweis">Löscht Steckbrief, Lerntage und Vokabeln endgültig. Zum Bestätigen den Vornamen eintippen.</p>
        <div className="zeile"><input value={loeschText} onChange={(e) => setLoeschText(e.target.value)} placeholder={kind.name} style={{ maxWidth: 220 }} /><button className="rot" disabled={loeschText.trim() !== kind.name} onClick={loeschen}>Endgültig löschen</button></div>
      </div>
    </>
  );
}

function Bericht({ b, gemailt }) {
  const r = b.bericht;
  return (
    <details className="verlauf" open={false}>
      <summary style={{ cursor: 'pointer' }}><b>Woche {datum(b.von)} bis {datum(b.bis)}</b> <span className="klein">· {b.aktiveTage} Lerntage · {b.vokabeln?.sicher ?? 0} Vokabeln sicher{gemailt ? ' · per E-Mail verschickt' : ''}</span></summary>
      {!r ? <p className="klein">In dieser Woche wurde nicht mit Ace gelernt.</p> : (
        <div style={{ marginTop: 8 }}>
          <p style={{ margin: '0 0 8px' }}>{r.ueberblick}</p>
          {(r.faecher || []).map((f, i) => <p key={i} style={{ margin: '4px 0' }}><b>{f.fach}:</b> {f.themen} <span className="klein">– {f.stand}</span></p>)}
          <p style={{ margin: '8px 0 4px' }}><b>Fortschritte:</b> {r.fortschritte}</p>
          <p style={{ margin: '4px 0' }}><b>Baustellen:</b> {r.baustellen}</p>
          <p style={{ margin: '4px 0' }}><b>Nächste Woche:</b> {r.naechsteWoche}</p>
          {(r.tippsFuerEltern || []).length > 0 && <p style={{ margin: '4px 0' }}><b>Tipps für euch:</b> {r.tippsFuerEltern.join(' ')}</p>}
          {(b.pruefungen || []).length > 0 && <p className="klein">Anstehend: {b.pruefungen.map((x) => `${x.fach} ${x.art} (${datum(x.datum)})`).join(', ')}</p>}
        </div>
      )}
    </details>
  );
}
