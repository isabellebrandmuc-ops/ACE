'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { dateienVorbereiten, ANNEHMEN, istPdf } from '@/lib/dateien';
import FachChat from './FachChat';

const datum = (ts) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: 'numeric', month: 'numeric', year: '2-digit' }).format(new Date(ts));
const gleich = (a, b) => String(a || '').toLowerCase().replace(/[^a-zäöüß]/g, '').slice(0, 4) === String(b || '').toLowerCase().replace(/[^a-zäöüß]/g, '').slice(0, 4);

/** Unterlagen pro Fach. kindId gesetzt = Elternansicht, sonst Kind (mit „Mit Ace üben“). */
export default function Faecher({ kindId, ueben }) {
  const q = kindId ? `?kind=${kindId}` : '';
  const [d, setD] = useState(null);
  const [fach, setFach] = useState('');
  const [neuesFach, setNeuesFach] = useState('');
  const [art, setArt] = useState('Arbeitsblatt');
  const [titel, setTitel] = useState('');
  const [meldung, setMeldung] = useState(null);
  const [offen, setOffen] = useState(null); // {id, inhalt}
  const [raum, setRaum] = useState('chat');
  const [noten, setNoten] = useState([]);
  useEffect(() => { api(`/api/noten${q}`).then((r) => setNoten(r.noten)).catch(() => {}); }, [kindId]); // eslint-disable-line react-hooks/exhaustive-deps
  const laden = () => api(`/api/dokumente${q}`).then((r) => { setD(r); setFach((f) => f || r.faecher[0] || ''); }).catch((e) => setMeldung({ art: 'fehler', text: e.message }));
  useEffect(() => { laden(); }, [kindId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <div className="karte"><p className="status">{meldung?.text || 'Lädt …'}</p></div>;

  const faecher = [...d.faecher]; if (fach && !faecher.some((f) => gleich(f, fach))) faecher.push(fach);
  const liste = d.dokumente.filter((x) => gleich(x.fach, fach));
  const ohneFach = d.dokumente.filter((x) => !x.fach);

  async function hoch(dateien) {
    if (!dateien.length || !fach) return;
    const liste = [...dateien], pdfs = liste.filter(istPdf), bilder = liste.filter((f) => !istPdf(f));
    const melde = (text) => setMeldung({ art: 'laeuft', text });
    const fertig = [];
    try {
      // Jedes PDF einzeln (wird komplett gelesen)
      for (const [i, f] of pdfs.entries()) {
        const inhalt = await dateienVorbereiten([f], { fortschritt: melde });
        melde(`PDF ${i + 1} von ${pdfs.length}: Ace liest „${f.name}“ …`);
        const r = await api(`/api/dokumente${q}`, { fach, art, titel: titel.trim(), ...inhalt });
        if (r.weiter) await weiterlesen(r.weiter.id, 0, r.weiter.seiten, true);
        fertig.push(r.dokument.titel);
      }
      // Fotos in Gruppen zu 6, alle in EINE Unterlage
      let dokId = null, dokTitel = '';
      for (let i = 0; i < bilder.length; i += 6) {
        const gruppe = bilder.slice(i, i + 6);
        melde(`Fotos ${i + 1}–${i + gruppe.length} von ${bilder.length}: Ace liest … (bis zu einer Minute pro Gruppe)`);
        const inhalt = await dateienVorbereiten(gruppe, { maxDateien: 6 });
        const r = await api(`/api/dokumente${q}`, { fach, art, titel: titel.trim(), anhaengen: dokId || undefined, ...inhalt });
        dokId = r.dokument.id; dokTitel = r.dokument.titel;
      }
      if (dokId) fertig.push(`${dokTitel} (${bilder.length} Foto${bilder.length > 1 ? 's' : ''})`);
      setTitel(''); await laden();
      setMeldung({ art: 'ok', text: `Alles gespeichert in ${fach}: ${fertig.join(' · ')}` });
    } catch (e) {
      await laden();
      setMeldung({ art: 'fehler', text: `${e.message}${fertig.length ? ` Schon gespeichert: ${fertig.join(' · ')}.` : ''}` });
    }
  }
  async function nachreichen(x, dateien) {
    const liste = [...dateien]; if (!liste.length) return;
    try {
      const pdfs = liste.filter(istPdf), bilder = liste.filter((f) => !istPdf(f));
      for (const f of pdfs) { setMeldung({ art: 'laeuft', text: `Speichere „${f.name}“ …` }); await api(`/api/dokumente${q}`, { original: x.id, ...(await dateienVorbereiten([f], { fortschritt: (t) => setMeldung({ art: 'laeuft', text: t }) })) }); }
      for (let i = 0; i < bilder.length; i += 6) { setMeldung({ art: 'laeuft', text: `Speichere Fotos ${i + 1}–${Math.min(bilder.length, i + 6)} …` }); await api(`/api/dokumente${q}`, { original: x.id, ...(await dateienVorbereiten(bilder.slice(i, i + 6), { maxDateien: 6 })) }); }
      await laden(); setMeldung({ art: 'ok', text: `Original zu „${x.titel}“ gespeichert.` });
    } catch (e) { setMeldung({ art: 'fehler', text: e.message }); }
  }
  async function weiterlesen(id, gelesen, seiten, still = false) {
    let g = gelesen;
    while (true) {
      setMeldung({ art: 'laeuft', text: `Eingescanntes PDF: Ace liest Seite ${g + 1}–${Math.min(seiten, g + 4)} von ${seiten} … Bitte die Seite offen lassen.` });
      const r = await api(`/api/dokumente/seiten${q}`, { id });
      g = r.gelesen;
      if (r.fertig) break;
    }
    if (still) return;
    await laden();
    setMeldung({ art: 'ok', text: `Fertig: alle ${seiten} Seiten gelesen und gespeichert.` });
  }
  async function zeigen(x) {
    if (offen?.id === x.id) { setOffen(null); return; }
    const r = await api(`/api/dokumente${q ? q + '&' : '?'}id=${x.id}`); setOffen({ id: x.id, inhalt: r.dokument.inhalt });
  }
  async function loeschen(x) {
    if (!confirm(`„${x.titel}“ löschen?`)) return;
    await api(`/api/dokumente${q ? q + '&' : '?'}id=${x.id}`, null, 'DELETE'); laden();
  }
  async function verschieben(x, nach) {
    await api(`/api/dokumente${q}`, { id: x.id, fach: nach, art: x.art, titel: x.titel }); laden();
  }

  return (
    <div className="karte">
      <h2>{kindId ? 'Unterlagen pro Fach' : 'Meine Fächer'}</h2>
      <p className="hinweis">{kindId
        ? 'Wähle ein Fach und lade Arbeitsblätter, Aufgaben, Merkblätter oder Proben hoch (Foto oder PDF). Ace liest sie aus und nutzt sie beim Üben, besonders vor Prüfungen.'
        : 'Hier liegen deine Unterlagen. Tipp auf „Mit Ace üben“, dann arbeitet Ace genau damit.'}</p>
      <div className="chips fachchips">
        {faecher.map((f) => <button key={f} className={gleich(f, fach) ? 'gelb' : 'rand'} onClick={() => { setFach(f); setOffen(null); setMeldung(null); }}>{f} <span className="klein">{d.dokumente.filter((x) => gleich(x.fach, f)).length || ''}</span></button>)}
        <form className="zeile" onSubmit={(e) => { e.preventDefault(); if (neuesFach.trim()) { setFach(neuesFach.trim()); setNeuesFach(''); } }}>
          <input value={neuesFach} onChange={(e) => setNeuesFach(e.target.value)} placeholder="Neues Fach" style={{ width: 140 }} aria-label="Neues Fach" />
          <button className="rand klein-btn" disabled={!neuesFach.trim()}>+</button>
        </form>
      </div>
      {!fach ? <p className="klein">Leg zuerst ein Fach an oder trag den Stundenplan ein.</p> : (
        <>
          <h3 style={{ marginTop: 14 }}>{fach}</h3>
          <div className="segment" role="tablist" style={{ marginBottom: 12 }}>
            {[['chat', 'Ace-Chat'], ['unterlagen', `Unterlagen (${liste.length})`], ['noten', 'Noten']].map(([k, l]) => <button key={k} role="tab" aria-selected={raum === k} className={raum === k ? 'an' : ''} onClick={() => setRaum(k)}>{l}</button>)}
          </div>
          {raum === 'chat' && <FachChat fach={fach} kindId={kindId} eingebettet />}
          {raum === 'noten' && (() => { const n = noten.filter((x) => gleich(x.fach, fach)); const m = n.length ? n.reduce((a, x) => a + x.note, 0) / n.length : null;
            return n.length === 0 ? <p className="klein">Noch keine Noten in {fach}. Eintragen unter „Erfolge“.</p> : (
              <><p>Durchschnitt aller Noten: <b>{m.toFixed(2).replace('.', ',')}</b> <span className="klein">(genauer Schnitt unter „Erfolge“)</span></p>
              <ul className="belohnungen">{n.map((x) => <li key={x.id}><span>{x.art}{x.thema ? ` · ${x.thema}` : ''} <span className="klein">{x.datum.split('-').reverse().join('.')}</span></span><b>{String(x.note).replace('.', ',')}</b></li>)}</ul></>); })()}
          {raum === 'unterlagen' && <>
          {liste.length === 0 ? <p className="klein">Noch keine Unterlagen in {fach}.</p> : (
            <ul className="doks">{liste.map((x) => (
              <li key={x.id}>
                <div className="zeile" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <button className="link" onClick={() => zeigen(x)}><b>{x.titel}</b> <span className="chip">{x.art}</span><br /><span className="klein">{datum(x.erstellt_am)} · {x.von === 'kind' ? 'vom Kind' : 'von Eltern'}{x.seiten ? ` · ${x.status === 'laeuft' ? `${x.gelesen} von ${x.seiten} Seiten gelesen` : `${x.seiten} Seiten`}` : ''}{x.zusammenfassung ? ` · ${x.zusammenfassung}` : ''}</span></button>
                  <span className="zeile">
                    {x.status === 'laeuft' && <button className="klein-btn" onClick={() => weiterlesen(x.id, x.gelesen, x.seiten).catch((e) => setMeldung({ art: 'fehler', text: e.message }))}>Weiterlesen</button>}
                    {ueben && x.status !== 'laeuft' && <button className="klein-btn" onClick={() => ueben(x)}>Mit Ace üben</button>}
                    <select aria-label="In anderes Fach verschieben" value="" onChange={(e) => e.target.value && verschieben(x, e.target.value)} style={{ width: 'auto' }}><option value="">Verschieben</option>{faecher.filter((f) => !gleich(f, fach)).map((f) => <option key={f}>{f}</option>)}</select>
                    <button className="x" aria-label="Löschen" onClick={() => loeschen(x)}>✕</button>
                  </span>
                </div>
                {x.dateien?.length > 0 ? <div className="originale">{x.dateien.map((f, i) => f.typ === 'application/pdf'
                  ? <a key={f.id} className="btn rand klein-btn" href={`/api/dateien/${f.id}`} target="_blank" rel="noopener">PDF öffnen</a>
                  : <a key={f.id} className="daumen" href={`/api/dateien/${f.id}`} target="_blank" rel="noopener" title={`Foto ${i + 1} groß öffnen`}><img src={`/api/dateien/${f.id}`} alt={`Foto ${i + 1} von ${x.titel}`} loading="lazy" /></a>)}</div>
                  : <div className="originale"><span className="klein">Original fehlt (vor dem 10.12. hochgeladen).</span> <label className="btn rand klein-btn">Foto/PDF nachreichen<input type="file" accept={ANNEHMEN} multiple hidden onChange={(e) => { nachreichen(x, e.target.files); e.target.value = ''; }} /></label></div>}
                {offen?.id === x.id && <pre className="dokinhalt">{offen.inhalt}</pre>}
              </li>
            ))}</ul>
          )}
          <div className="raster" style={{ marginTop: 10 }}>
            <div><label htmlFor="da">Art</label><select id="da" value={art} onChange={(e) => setArt(e.target.value)}>{d.arten.map((a) => <option key={a}>{a}</option>)}</select></div>
            <div><label htmlFor="dt">Titel (optional)</label><input id="dt" value={titel} onChange={(e) => setTitel(e.target.value)} placeholder="Ace schlägt sonst einen vor" /></div>
          </div>
          <div className="zeile" style={{ marginTop: 10 }}>
            <label className="btn rand fotoknopf">In {fach} hochladen (Foto oder PDF)<input type="file" accept={ANNEHMEN} multiple hidden onChange={(e) => { hoch(e.target.files); e.target.value = ''; }} /></label>
          </div>
          <p className="klein">Du kannst beliebig viele Fotos auf einmal wählen; sie werden zu einer Unterlage. PDFs liest Ace komplett, auch dicke (bis 300 Seiten). Eingescannte PDFs dauern länger, etwa eine halbe Minute pro 4 Seiten.</p>
          </>}
        </>
      )}
      {ohneFach.length > 0 && <p className="klein">{ohneFach.length} Unterlage(n) ohne Fach – bitte zuordnen.</p>}
      {meldung && <div className={`meldung ${meldung.art}`} role="status">{meldung.art === 'laeuft' && <span className="kreisel" aria-hidden="true" />}{meldung.text}</div>}
    </div>
  );
}
