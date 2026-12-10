'use client';
import TagesDateien from './TagesDateien';
import { useEffect, useState, useCallback, useRef } from 'react';
import { api } from '@/lib/api';

const heuteIso = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());
const plus = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const kurz = (iso) => { const [, m, d] = iso.split('-'); return `${Number(d)}.${Number(m)}.`; };
const zeit = (ts) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(ts));

/** Eltern sehen hier für einen Tag genau das, was das Kind in Ace sieht – nur lesend. */
export default function TagAnsicht({ kind }) {
  const [tag, setTag] = useState(heuteIso());
  const [d, setD] = useState(null);
  const [fehler, setFehler] = useState('');
  const chatRef = useRef(null);
  const laden = useCallback(() => api(`/api/kinder/${kind.id}/tag?tag=${tag}`).then((r) => { setD(r); setFehler(''); }).catch((e) => setFehler(e.message)), [kind.id, tag]);
  useEffect(() => { setD(null); laden(); }, [laden]);
  useEffect(() => { // live mitlesen, solange „heute“ angezeigt wird
    if (tag !== heuteIso()) return;
    const i = setInterval(() => { if (document.visibilityState === 'visible') laden(); }, 20000);
    return () => clearInterval(i);
  }, [tag, laden]);

  const t = d?.lerntag;
  const a = t?.analyse;
  const ha = a?.hausaufgaben || [];
  const istHeute = tag === heuteIso();

  return (
    <>
      <div className="karte">
        <div className="zeile" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>{istHeute ? `Heute bei ${kind.name}` : `${kind.name} am ${d?.wt || ''}, ${kurz(tag)}`}</h2>
          <div className="zeile">
            <button className="rand" onClick={() => setTag(plus(tag, -1))} aria-label="Vorheriger Tag">←</button>
            <input type="date" value={tag} max={heuteIso()} onChange={(e) => e.target.value && setTag(e.target.value)} style={{ width: 'auto' }} />
            <button className="rand" disabled={istHeute} onClick={() => setTag(plus(tag, 1))} aria-label="Nächster Tag">→</button>
          </div>
        </div>
        <p className="hinweis" style={{ margin: '8px 0 0' }}>
          Du siehst hier genau, was {kind.name} in Ace sieht und schreibt.{istHeute ? ' Die Ansicht aktualisiert sich alle 20 Sekunden.' : ''}
          {t?.aktualisiert_am ? ` Zuletzt aktiv um ${zeit(t.aktualisiert_am)} Uhr.` : ''}
        </p>
        {d?.lerntage?.length > 0 && (
          <div className="chips" style={{ marginTop: 10 }}>
            <span className="klein" style={{ alignSelf: 'center' }}>Lerntage:</span>
            {d.lerntage.slice(0, 14).map((x) => <button key={x} className={x === tag ? 'gelb' : 'rand'} style={{ minHeight: 32, padding: '2px 10px', fontSize: 13 }} onClick={() => setTag(x)}>{kurz(x)}</button>)}
          </div>
        )}
      </div>
      {fehler && <p className="fehler">{fehler}</p>}
      {!d ? <p className="status">Lädt …</p> : (
        <>
          {d.frei && <div className="karte"><p style={{ margin: 0 }}>Schulfrei: <b>{d.frei.name}</b>{d.frei.bis ? ` bis ${kurz(d.frei.bis)}` : ''}</p></div>}
          {!t && <div className="karte"><p style={{ margin: 0 }}>An diesem Tag hat {kind.name} noch nicht mit Ace gearbeitet.</p></div>}

          {d.tagesplan && (
            <div className="karte">
              <div className="zeile" style={{ justifyContent: 'space-between' }}><h2 style={{ margin: 0 }}>Tagesplan</h2><span className="chip gelb">{d.tagesplan.erledigt} / {d.tagesplan.gesamt} erledigt</span></div>
              <div className="fortschritt"><span style={{ width: `${d.tagesplan.gesamt ? Math.round(d.tagesplan.erledigt / d.tagesplan.gesamt * 100) : 0}%` }} /></div>
              <ul className="plan plan-anl">{d.tagesplan.liste.map((x) => (
                <li key={x.id} className={x.erledigt ? 'fertig' : ''}><label><input type="checkbox" checked={!!x.erledigt} readOnly disabled /><span><b>{x.titel}</b>{x.hinweis ? <span className="klein"> · {x.hinweis}</span> : null}</span></label>
                  {(x.schritte?.length || x.faecher?.length) ? <details className="anleitung"><summary className="klein">Anleitung von Ace</summary>{x.schritte?.length > 0 && <ol>{x.schritte.map((st, i) => <li key={i}>{st}</li>)}</ol>}{x.faecher?.length > 0 && <div className="morgenfaecher">{x.faecher.map((f, i) => <div key={i} className="mf"><b>{f.fach}</b>{f.letzteStunde && f.letzteStunde !== 'unbekannt' ? <span className="klein"> · Letzte Stunde: {f.letzteStunde}</span> : null}<div>{f.aufgabe}</div></div>)}</div>}</details> : null}</li>
              ))}</ul>
            </div>
          )}

          <div className="karte">
            <div className="zeile" style={{ justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0 }}>Wochenziel und Fokus</h2>
              <span className="zeile">{d.serie > 0 && <span className="chip gelb">{d.serie} {d.serie === 1 ? 'Lerntag' : 'Lerntage'} am Stück</span>}<span className="chip">{t?.fokusrunden || 0} Fokusrunde{(t?.fokusrunden || 0) === 1 ? '' : 'n'} à {d.fokusMinuten} Min.</span></span>
            </div>
            <p style={{ margin: '8px 0 0' }}>{d.wochenziel ? <>Wochenziel von {kind.name}: <b>„{d.wochenziel.ziel}“</b>{d.wochenziel.bilanz ? ` · Bilanz: ${{ geschafft: 'geschafft', teilweise: 'teilweise geschafft', nicht: 'nicht geschafft' }[d.wochenziel.bilanz.ergebnis]}${d.wochenziel.bilanz.notiz ? ` („${d.wochenziel.bilanz.notiz}“)` : ''}` : ''}</> : <span className="klein">{kind.name} hat für diese Woche noch kein Ziel gesetzt.</span>}</p>
            {t?.reflexion && (
              <div style={{ marginTop: 10 }}>
                <b>Selbsteinschätzung:</b>{' '}
                {Object.entries(t.reflexion.ampel || {}).map(([f, v]) => <span key={f} className="chip" style={{ marginRight: 4, background: { gruen: '#1b8a4b', gelb: '#f2b600', rot: '#c62828' }[v], color: v === 'gelb' ? '#1d1d3a' : '#fff' }}>{f}: {{ gruen: 'sitzt', gelb: 'wackelt', rot: 'unklar' }[v]}</span>)}
                {t.reflexion.vorsatz && <p style={{ margin: '6px 0 0' }}>Vorsatz für morgen: „{t.reflexion.vorsatz}“</p>}
              </div>
            )}
            {d.buecher?.length > 0 && <p className="klein" style={{ margin: '10px 0 0' }}>Gerade dran: {d.buecher.map((b) => `${b.fach}: ${b.aktuell || 'nicht eingestellt'}`).join(' · ')}</p>}
          </div>

          {t?.abschluss && (
            <div className="karte" style={{ borderLeft: '5px solid var(--yel)' }}>
              <h2>Zusammenfassung der Sitzung</h2>
              <p style={{ margin: '0 0 6px' }}>{t.abschluss.elternhinweis}</p>
              <p className="klein" style={{ margin: 0 }}>An {kind.name}: „{t.abschluss.zusammenfassung}“</p>
              <p style={{ margin: '8px 0 0' }}><b>Gut lief:</b> {t.abschluss.gut}<br /><b>Noch üben:</b> {t.abschluss.ueben}</p>
            </div>
          )}

          {a && (
            <div className="karte">
              <h2>Heft und Hausaufgabenheft</h2>
              <TagesDateien kindId={kind.id} tag={tag} />
              {(a.faecher || []).map((f, i) => (
                <div className="fach" key={i}><h3>{f.fach}: {f.thema}</h3><ul>{(f.kernpunkte || []).map((k, j) => <li key={j}>{k}</li>)}{(f.offen || []).map((k, j) => <li key={'o' + j} className="offen">{k}</li>)}</ul></div>
              ))}
              {ha.length > 0 && (<><h3>Hausaufgaben</h3><div className="ha">{ha.map((h, i) => (
                <label key={i}><input type="checkbox" checked={!!t.erledigt?.[i]} readOnly disabled /><span><b>{h.fach}</b> {h.aufgabe}{h.bis ? <span className="klein"> bis {h.bis}</span> : null}</span></label>
              ))}</div></>)}
              {(a.unleserlich || []).filter(Boolean).length > 0 && <p className="klein">Nicht sicher lesbar: {a.unleserlich.filter(Boolean).join('; ')}</p>}
            </div>
          )}

          {(t?.material || []).length > 0 && (
            <div className="karte">
              <h2>Hochgeladenes Lernmaterial</h2>
              {t.material.map((m, i) => (
                <details key={i} className="verlauf"><summary style={{ cursor: 'pointer' }}><b>{m.titel}</b></summary><p style={{ whiteSpace: 'pre-wrap', margin: '8px 0 0' }}>{m.inhalt}</p></details>
              ))}
            </div>
          )}

          {(t?.chat || []).length > 0 && (
            <div className="karte">
              <h2>Gespräch mit Ace <span className="chip">{t.chat.length} Nachrichten</span></h2>
              <div className="chat" ref={chatRef} style={{ maxHeight: '70dvh' }}>
                {t.chat.map((m, i) => <div key={i} className={`nachricht ${m.role === 'user' ? 'kind-n' : 'ace-n'}`}>{m.content}</div>)}
              </div>
            </div>
          )}

          <div className="karte">
            <h2>Vokabeln</h2>
            <p className="hinweis" style={{ margin: '0 0 8px' }}>{d.vokabeln.alle} im Karteikasten · {d.vokabeln.sicher} sicher · {d.vokabeln.faellig} heute fällig · {d.vokabeln.neu} an diesem Tag neu</p>
            {d.vokabeln.liste.length > 0 && (
              <details><summary style={{ cursor: 'pointer' }}>Alle Vokabeln anzeigen</summary>
                <div className="scroll"><table className="liste"><thead><tr><th>Fach</th><th>Wort</th><th>Bedeutung</th><th>Kasten</th><th>Merkhilfe</th></tr></thead><tbody>
                  {d.vokabeln.liste.map((v, i) => <tr key={i}><td>{v.fach}</td><td>{v.wort}</td><td>{v.bedeutung}</td><td>{v.kasten}</td><td className="klein">{v.merkhilfe}</td></tr>)}
                </tbody></table></div>
              </details>
            )}
          </div>

          {d.pruefungen.length > 0 && (
            <div className="karte">
              <h2>Anstehende Prüfungen</h2>
              {d.pruefungen.map((x, i) => <p key={i} style={{ margin: '4px 0' }}><b>{x.fach}</b> {x.art} am {kurz(x.datum)} <span className="klein">({x.inTagen === 0 ? 'heute' : x.inTagen === 1 ? 'morgen' : `in ${x.inTagen} Tagen, ${x.schultage} Schultage`}){x.thema ? ` · ${x.thema}` : ''}</span></p>)}
            </div>
          )}
        </>
      )}
    </>
  );
}
