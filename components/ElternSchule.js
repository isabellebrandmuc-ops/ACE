'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { dateienVorbereiten, ANNEHMEN } from '@/lib/dateien';

export function verkleinern(datei, max = 1600) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/jpeg', 0.85).split(',')[1]);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => ok(null);
    img.src = URL.createObjectURL(datei);
  });
}
async function scannen(kindId, art, dateien, melde) {
  const inhalt = await dateienVorbereiten(dateien, { maxBild: 2000, fortschritt: (text) => melde?.({ art: 'laeuft', text }) });
  melde?.({ art: 'laeuft', text: `Ace liest ${art === 'zeugnis' ? 'das Zeugnis' : 'das Inhaltsverzeichnis'} … das dauert bis zu einer Minute.` });
  return (await api(`/api/kinder/${kindId}/scan`, { art, ...inhalt })).ergebnis;
}

/** Gut sichtbare Statusmeldung: läuft, gespeichert oder Fehler. */
function Meldung({ m }) {
  if (!m) return null;
  return <div className={`meldung ${m.art}`} role="status" aria-live="polite">{m.art === 'laeuft' && <span className="kreisel" aria-hidden="true" />}{m.text}</div>;
}

/** Zeugnisse und Lehrer-Feedback. Liegt im Profil und wird mit „Speichern“ gesichert. */
export function SchulKarte({ kindId, p, speichereFeld }) {
  const zeugnisse = p.zeugnisse || [], feedback = p.lehrerfeedback || [];
  const [entwurf, setEntwurf] = useState(null); // {jahr, art, notenText, bemerkung}
  const [meldung, setMeldung] = useState(null);
  const setze = async (f, v, text) => {
    try { await speichereFeld(f, v); setMeldung(text ? { art: 'ok', text } : null); }
    catch (e) { setMeldung({ art: 'fehler', text: `Nicht gespeichert: ${e.message}` }); }
  };
  const [fb, setFb] = useState({ datum: '', fach: '', von: '', notiz: '' });
  const leer = { jahr: '', art: 'Jahreszeugnis', notenText: '', bemerkung: '' };
  async function foto(dateien) {
    if (!dateien.length) return;
    setMeldung({ art: 'laeuft', text: 'Ace liest das Zeugnis … das dauert bis zu einer Minute.' });
    try {
      const r = await scannen(kindId, 'zeugnis', dateien, setMeldung);
      const neue = (r.zeugnisse || (r.noten ? [r] : [])).filter((z) => z.noten && Object.keys(z.noten).length)
        .map((z) => ({ jahr: z.jahr || 'ohne Jahr', art: z.art || 'Zeugnis', bemerkung: z.bemerkung || '', noten: z.noten }));
      if (!neue.length) { setMeldung({ art: 'fehler', text: 'Ace konnte keine Noten erkennen. Bitte ein schärferes Foto versuchen oder von Hand eintragen.' }); return; }
      await setze('zeugnisse', [...zeugnisse, ...neue].sort((a, b) => String(b.jahr).localeCompare(String(a.jahr))),
        neue.length === 1 ? `Gespeichert: ${neue[0].art} ${neue[0].jahr} mit ${Object.keys(neue[0].noten).length} Fächern. Bitte kurz in der Tabelle prüfen – mit ✕ entfernst du es wieder.`
          : `Gespeichert: ${neue.length} Zeugnisse (${neue.map((z) => z.jahr).join(', ')}). Bitte kurz in der Tabelle prüfen – mit ✕ entfernst du einzelne wieder.`);
    } catch (e) { setMeldung({ art: 'fehler', text: e.message }); }
  }
  async function uebernehmen() {
    const noten = Object.fromEntries(entwurf.notenText.split('\n').map((z) => z.split(/[:=]/)).filter((x) => x.length >= 2 && x[0].trim()).map(([f, ...n]) => [f.trim(), n.join(':').trim()]));
    const neu = [...zeugnisse, { jahr: entwurf.jahr, art: entwurf.art, bemerkung: entwurf.bemerkung, noten }].sort((a, b) => String(b.jahr).localeCompare(String(a.jahr)));
    await setze('zeugnisse', neu, `Gespeichert: ${entwurf.art} ${entwurf.jahr}.`); setEntwurf(null);
  }
  const faecher = [...new Set(zeugnisse.flatMap((z) => Object.keys(z.noten || {})))];
  return (
    <div className="karte">
      <h2>Schule: Zeugnisse und Lehrer-Feedback</h2>
      <p className="hinweis">Wird sofort gespeichert. Ace nutzt das, um Schwerpunkte zu setzen. Er spricht Noten und Rückmeldungen nicht von sich aus an und bewertet das Kind nie über Noten.</p>
      <h3>Zeugnisse</h3>
      {zeugnisse.length === 0 ? <p className="klein">Noch keine Zeugnisse.</p> : (
        <div className="scroll"><table className="noten"><thead><tr><th>Fach</th>{zeugnisse.map((z, i) => <th key={i}>{z.jahr}<br /><span className="klein">{z.art}</span> <button className="x" aria-label="Zeugnis entfernen" onClick={() => setze('zeugnisse', zeugnisse.filter((_, j) => j !== i), 'Zeugnis entfernt.')}>✕</button></th>)}</tr></thead>
          <tbody>{faecher.map((f) => <tr key={f}><td><b>{f}</b></td>{zeugnisse.map((z, i) => <td key={i}>{z.noten?.[f] || ''}</td>)}</tr>)}</tbody></table></div>
      )}
      {zeugnisse.filter((z) => z.bemerkung).map((z, i) => <p key={i} className="klein"><b>{z.jahr}:</b> {z.bemerkung}</p>)}
      {!entwurf ? (
        <div className="zeile" style={{ marginTop: 10 }}>
          <label className="btn rand fotoknopf">Zeugnis hochladen (Foto oder PDF)<input type="file" accept={ANNEHMEN} multiple hidden onChange={(e) => { foto(e.target.files); e.target.value = ''; }} /></label>
          <button className="rand" onClick={() => setEntwurf(leer)}>Von Hand eintragen</button>
        </div>
      ) : (
        <div className="fach" style={{ marginTop: 10 }}>
          <div className="raster">
            <div><label htmlFor="zj">Schuljahr</label><input id="zj" placeholder="2025/26" value={entwurf.jahr} onChange={(e) => setEntwurf({ ...entwurf, jahr: e.target.value })} /></div>
            <div><label htmlFor="za">Art</label><select id="za" value={entwurf.art} onChange={(e) => setEntwurf({ ...entwurf, art: e.target.value })}>{['Jahreszeugnis', 'Zwischenzeugnis', 'Halbjahr', 'Notenbild'].map((a) => <option key={a}>{a}</option>)}</select></div>
          </div>
          <div className="feld"><label htmlFor="zn">Noten (eine Zeile pro Fach, „Fach: Note“)</label><textarea id="zn" rows={6} placeholder={'Mathematik: 3\nEnglisch: 2\nLatein: 4'} value={entwurf.notenText} onChange={(e) => setEntwurf({ ...entwurf, notenText: e.target.value })} /></div>
          <div className="feld"><label htmlFor="zb">Bemerkung</label><textarea id="zb" value={entwurf.bemerkung} onChange={(e) => setEntwurf({ ...entwurf, bemerkung: e.target.value })} /></div>
          <div className="zeile"><button disabled={!entwurf.jahr.trim() || !entwurf.notenText.trim()} onClick={uebernehmen}>Übernehmen</button><button className="rand" onClick={() => setEntwurf(null)}>Verwerfen</button></div>
        </div>
      )}
      <Meldung m={meldung} />

      <h3 style={{ marginTop: 18 }}>Rückmeldungen von Lehrkräften</h3>
      <p className="klein">z. B. aus dem Elternsprechtag: „Arbeitet mündlich gut mit, vergisst oft Hausaufgaben.“</p>
      {feedback.map((x, i) => (
        <div key={i} className="verlauf"><h3>{x.datum ? x.datum.split('-').reverse().join('.') : ''} {x.fach && <span className="chip">{x.fach}</span>} {x.von && <span className="klein">{x.von}</span>} <button className="x" aria-label="Entfernen" onClick={() => setze('lehrerfeedback', feedback.filter((_, j) => j !== i), 'Rückmeldung entfernt.')}>✕</button></h3><p style={{ margin: 0 }}>{x.notiz}</p></div>
      ))}
      <div className="raster" style={{ marginTop: 8 }}>
        <div><label htmlFor="fd">Datum</label><input id="fd" type="date" value={fb.datum} onChange={(e) => setFb({ ...fb, datum: e.target.value })} /></div>
        <div><label htmlFor="ff">Fach</label><input id="ff" placeholder="Latein" value={fb.fach} onChange={(e) => setFb({ ...fb, fach: e.target.value })} /></div>
        <div><label htmlFor="fv">Von</label><input id="fv" placeholder="Frau Huber" value={fb.von} onChange={(e) => setFb({ ...fb, von: e.target.value })} /></div>
      </div>
      <div className="feld"><label htmlFor="fn">Rückmeldung</label><textarea id="fn" value={fb.notiz} onChange={(e) => setFb({ ...fb, notiz: e.target.value })} /></div>
      <button className="rand" disabled={!fb.notiz.trim()} onClick={() => { setze('lehrerfeedback', [fb, ...feedback].slice(0, 40), 'Rückmeldung gespeichert.'); setFb({ datum: '', fach: '', von: '', notiz: '' }); }}>Rückmeldung hinzufügen</button>
    </div>
  );
}

/** Schulbücher mit Inhaltsverzeichnis (eigene Tabelle, speichert sofort). */
export function BuecherKarte({ kindId }) {
  const [liste, setListe] = useState(null);
  const [entwurf, setEntwurf] = useState(null); // {id?, fach, titel, kapitelText, aktuell}
  const [meldung, setMeldung] = useState(null);
  const setStatus = (text) => setMeldung(text ? { art: /^Gespeichert|erkannt/.test(text) ? 'ok' : 'fehler', text } : null);
  const laden = () => api(`/api/kinder/${kindId}/buecher`).then((r) => setListe(r.buecher)).catch(() => setListe([]));
  useEffect(() => { laden(); }, [kindId]); // eslint-disable-line react-hooks/exhaustive-deps
  const alsText = (k) => (k || []).map((x) => [x.nr, x.titel, x.seite ? `S. ${x.seite}` : ''].filter(Boolean).join(' | ')).join('\n');
  const ausText = (t) => t.split('\n').map((z) => z.trim()).filter(Boolean).map((z) => {
    const teile = z.split('|').map((s) => s.trim());
    if (teile.length >= 2) return { nr: teile.length >= 3 || /^[\d.]+$/.test(teile[0]) ? teile[0] : '', titel: teile.length >= 3 || /^[\d.]+$/.test(teile[0]) ? teile[1] : teile[0], seite: (teile[2] || (/^S\.|^\d+$/.test(teile[1]) ? teile[1] : '')).replace(/^S\.\s*/, '') };
    const m = z.match(/^([\d.]+)\s+(.*)$/);
    return m ? { nr: m[1], titel: m[2], seite: '' } : { nr: '', titel: z, seite: '' };
  });
  async function foto(dateien, direkt = false) {
    if (!dateien.length) return;
    setMeldung({ art: 'laeuft', text: 'Ace liest das Inhaltsverzeichnis … das dauert bis zu einer Minute.' });
    try {
      const r = await scannen(kindId, 'inhalt', dateien, setMeldung);
      if (!(r.kapitel || []).length) { setMeldung({ art: 'fehler', text: 'Ace konnte keine Kapitel erkennen. Bitte ein schärferes Foto oder die PDF-Seite mit dem Inhaltsverzeichnis versuchen.' }); return; }
      if (direkt) { // ohne offenen Entwurf: gleich speichern
        await api(`/api/kinder/${kindId}/buecher`, { fach: r.fach || 'Fach?', titel: r.titel || '', aktuell: '', kapitel: r.kapitel });
        await laden();
        setMeldung({ art: 'ok', text: `Gespeichert: ${r.fach || 'Buch'}${r.titel ? ` – ${r.titel}` : ''} mit ${r.kapitel.length} Kapiteln. Stell jetzt ein, welches Kapitel gerade dran ist.` });
        return;
      }
      setEntwurf((e) => ({ fach: e?.fach || r.fach || '', titel: e?.titel || r.titel || '', aktuell: e?.aktuell || '', id: e?.id, kapitelText: alsText(r.kapitel) }));
      setStatus(`${(r.kapitel || []).length} Kapitel erkannt. Bitte prüfen und speichern.`);
    } catch (e) { setStatus(e.message); }
  }
  async function speichern() {
    try {
      await api(`/api/kinder/${kindId}/buecher`, { id: entwurf.id, fach: entwurf.fach, titel: entwurf.titel, aktuell: entwurf.aktuell, kapitel: ausText(entwurf.kapitelText) });
      setEntwurf(null); setStatus('Gespeichert.'); laden();
    } catch (e) { setStatus(e.message); }
  }
  async function aktuellSetzen(b, aktuell) {
    setListe((l) => l.map((x) => (x.id === b.id ? { ...x, aktuell } : x)));
    await api(`/api/kinder/${kindId}/buecher`, { ...b, aktuell }).catch(() => {});
  }
  async function loeschen(b) {
    if (!confirm(`„${b.titel || b.fach}“ entfernen?`)) return;
    await api(`/api/kinder/${kindId}/buecher?buch=${b.id}`, null, 'DELETE'); laden();
  }
  const kap = (x) => `${x.nr} ${x.titel}`.trim();
  return (
    <div className="karte">
      <h2>Schulbücher</h2>
      <p className="hinweis">Fotografiere einmal das Inhaltsverzeichnis jedes Schulbuchs oder lade es als PDF hoch (z. B. von der Verlagsseite). Ace weiß dann, welches Kapitel gerade dran ist und was als Nächstes kommt. Einzelne Buchseiten fotografiert dein Kind nur vor Prüfungen mit „Material-Foto“.</p>
      {!liste ? <p className="status">Lädt …</p> : liste.length === 0 ? <p className="klein">Noch keine Bücher.</p> : liste.map((b) => (
        <div key={b.id} className="buchzeile fach">
          <div className="zeile" style={{ justifyContent: 'space-between' }}>
            <span><b>{b.fach}</b>{b.titel ? <span className="klein"> · {b.titel}</span> : null}<span className="klein"> · {b.kapitel.length} Kapitel</span></span>
            <span className="zeile"><button className="rand klein-btn" onClick={() => setEntwurf({ id: b.id, fach: b.fach, titel: b.titel, aktuell: b.aktuell, kapitelText: alsText(b.kapitel) })}>Bearbeiten</button><button className="x" aria-label="Buch entfernen" onClick={() => loeschen(b)}>✕</button></span>
          </div>
          <label className="klein" htmlFor={`ak-${b.id}`}>Gerade dran (kann auch dein Kind einstellen)</label>
          {b.kapitel.length ? (
            <select id={`ak-${b.id}`} value={b.aktuell} onChange={(e) => aktuellSetzen(b, e.target.value)}><option value="">bitte wählen</option>{b.kapitel.map((x, i) => <option key={i} value={kap(x)}>{kap(x)}</option>)}</select>
          ) : <input id={`ak-${b.id}`} defaultValue={b.aktuell} onBlur={(e) => e.target.value !== b.aktuell && aktuellSetzen(b, e.target.value)} />}
        </div>
      ))}
      {!entwurf ? (
        <div className="zeile" style={{ marginTop: 10 }}>
          <label className="btn rand fotoknopf">Inhaltsverzeichnis hochladen (Foto oder PDF)<input type="file" accept={ANNEHMEN} multiple hidden onChange={(e) => { foto(e.target.files, true); e.target.value = ''; }} /></label>
          <button className="rand" onClick={() => setEntwurf({ fach: '', titel: '', aktuell: '', kapitelText: '' })}>Von Hand anlegen</button>
        </div>
      ) : (
        <div className="fach" style={{ marginTop: 10 }}>
          <div className="raster">
            <div><label htmlFor="bf">Fach</label><input id="bf" placeholder="Mathematik" value={entwurf.fach} onChange={(e) => setEntwurf({ ...entwurf, fach: e.target.value })} /></div>
            <div><label htmlFor="bt">Titel</label><input id="bt" placeholder="Lambacher Schweizer 7" value={entwurf.titel} onChange={(e) => setEntwurf({ ...entwurf, titel: e.target.value })} /></div>
          </div>
          <div className="feld"><label htmlFor="bk">Kapitel (eine Zeile pro Kapitel, „Nr | Titel | Seite“)</label><textarea id="bk" rows={8} placeholder={'1 | Zuordnungen | 8\n1.1 | Proportionale Zuordnungen | 10'} value={entwurf.kapitelText} onChange={(e) => setEntwurf({ ...entwurf, kapitelText: e.target.value })} /></div>
          <div className="zeile">
            <button disabled={!entwurf.fach.trim() && !entwurf.titel.trim()} onClick={speichern}>Buch speichern</button>
            <label className="btn rand fotoknopf">{entwurf.kapitelText ? 'Weitere Seite hochladen' : 'Inhaltsverzeichnis hochladen (Foto oder PDF)'}<input type="file" accept={ANNEHMEN} multiple hidden onChange={async (e) => { const f = e.target.files; e.target.value = ''; const vorher = entwurf.kapitelText; await foto(f); if (vorher) setEntwurf((x) => ({ ...x, kapitelText: `${vorher}\n${x.kapitelText}` })); }} /></label>
            <button className="rand" onClick={() => { setEntwurf(null); setStatus(''); }}>Abbrechen</button>
          </div>
        </div>
      )}
      <Meldung m={meldung} />
    </div>
  );
}
