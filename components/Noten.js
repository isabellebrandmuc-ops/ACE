'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

const komma = (x, n = 2) => (x == null ? '–' : Number(x).toFixed(n).replace('.', ','));
const farbe = (x) => (x == null ? '' : x <= 2.5 ? 'gut' : x <= 3.5 ? 'mittel' : 'schlecht');
const datum = (iso) => (iso ? iso.split('-').reverse().join('.') : '');

/** Noten, Schnitt pro Fach, Zielnote und Lernplan. kindId = Elternansicht. */
export default function Noten({ kindId }) {
  const q = kindId ? `?kind=${kindId}` : '';
  const [d, setD] = useState(null);
  const [neu, setNeu] = useState({ fach: '', art: 'Ex', note: '', datum: new Date().toISOString().slice(0, 10), thema: '' });
  const [status, setStatus] = useState('');
  const [planFach, setPlanFach] = useState(null); // {fach, ziel, zielArt}
  const [plan, setPlan] = useState(null);
  const laden = () => api(`/api/noten${q}`).then(setD).catch((e) => setStatus(e.message));
  useEffect(() => { laden(); }, [kindId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <div className="karte"><p className="status">{status || 'Lädt …'}</p></div>;

  async function eintragen(e) {
    e.preventDefault();
    try { await api(`/api/noten${q}`, neu); setNeu({ ...neu, note: '', thema: '' }); setStatus(kindId ? 'Gespeichert.' : 'Gespeichert. +20 Punkte fürs Eintragen!'); laden(); } catch (x) { setStatus(x.message); }
  }
  async function loeschen(id) { if (!confirm('Note löschen?')) return; await api(`/api/noten${q ? q + '&' : '?'}id=${id}`, null, 'DELETE'); laden(); }
  async function planErstellen() {
    setPlan({ laedt: true });
    try {
      if (planFach.zielArt === 'schnitt') await api(`/api/noten${q}`, { ziel: { fach: planFach.fach, note: planFach.ziel } });
      const r = await api(`/api/noten/plan${q}`, planFach); setPlan(r); laden();
    } catch (x) { setPlan({ fehler: x.message }); }
  }
  const naechste = (fach) => (d.pruefungen || []).filter((p) => (p.fach || '').toLowerCase().slice(0, 4) === fach.toLowerCase().slice(0, 4) && p.datum >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.datum.localeCompare(b.datum))[0];

  return (
    <>
      <div className="karte">
        <h2>{kindId ? 'Noten' : 'Meine Noten'}</h2>
        {d.schnitte.length === 0 ? <p className="hinweis">Noch keine Noten eingetragen. Jede Note, die zurückkommt, gleich hier eintragen{kindId ? '' : ' (gibt 20 Punkte)'}.</p> : (
          <div className="scroll"><table className="noten notentabelle">
            <thead><tr><th>Fach</th><th>Schnitt</th><th>Ziel</th><th></th></tr></thead>
            <tbody>{d.schnitte.map((s) => (
              <tr key={s.fach}>
                <td><b>{s.fach}</b><br /><span className="klein">{s.anzahl} Note{s.anzahl > 1 ? 'n' : ''}{s.schnittGross != null ? ` · SA ${komma(s.schnittGross)}` : ''}{s.schnittKlein != null ? ` · klein ${komma(s.schnittKlein)}` : ''}</span></td>
                <td><span className={`notenchip ${farbe(s.schnitt)}`}>{komma(s.schnitt)}</span></td>
                <td>{s.ziel ? komma(s.ziel, 1) : '–'}</td>
                <td><button className="rand klein-btn" onClick={() => { setPlan(null); setPlanFach({ fach: s.fach, ziel: s.ziel || '', zielArt: 'schnitt' }); }}>Ziel-Plan</button></td>
              </tr>))}</tbody>
          </table></div>
        )}
        <p className="klein">Schnitt: Schulaufgaben und kleine Noten (Ex, Test, Abfrage, mündlich) zählen je zur Hälfte – so rechnen die meisten bayerischen Gymnasien. Bei Abweichungen gilt, was die Lehrkraft sagt.</p>
        {d.schnitte.length === 0 && <button className="rand klein-btn" onClick={() => { setPlan(null); setPlanFach({ fach: d.faecher[0] || '', ziel: '', zielArt: 'note' }); }}>Plan für eine Zielnote erstellen</button>}
      </div>

      {planFach && (
        <div className="karte check-karte">
          <h2>Plan für dein Ziel</h2>
          <div className="raster">
            <div><label htmlFor="pf">Fach</label><select id="pf" value={planFach.fach} onChange={(e) => setPlanFach({ ...planFach, fach: e.target.value })}>{[...new Set([...d.faecher, planFach.fach])].filter(Boolean).map((f) => <option key={f}>{f}</option>)}</select></div>
            <div><label htmlFor="pa">Ziel</label><select id="pa" value={planFach.zielArt} onChange={(e) => setPlanFach({ ...planFach, zielArt: e.target.value })}><option value="schnitt">Schnitt im Fach</option><option value="note">Note in der nächsten Prüfung</option></select></div>
            <div><label htmlFor="pz">Zielnote</label><input id="pz" inputMode="decimal" placeholder="z. B. 3 oder 2,5" value={planFach.ziel} onChange={(e) => setPlanFach({ ...planFach, ziel: e.target.value })} /></div>
          </div>
          {(() => { const p = naechste(planFach.fach); return <p className="klein">{p ? `Nächste Prüfung: ${p.art || 'Prüfung'} am ${datum(p.datum)}${p.thema ? ` · ${p.thema}` : ''}` : 'Keine Prüfung in diesem Fach eingetragen. Trag sie bei Prüfungen ein, dann plant Ace bis zum Termin.'}</p>; })()}
          <div className="zeile"><button disabled={!planFach.ziel || plan?.laedt} onClick={planErstellen}>Plan erstellen</button><button className="rand" onClick={() => { setPlanFach(null); setPlan(null); }}>Schließen</button></div>
          {plan?.laedt && <div className="meldung laeuft"><span className="kreisel" aria-hidden="true" />Ace rechnet und plant … das dauert bis zu einer Minute.</div>}
          {plan?.fehler && <div className="meldung fehler">{plan.fehler}</div>}
          {plan?.plan && (
            <>
              {plan.benoetigt != null && <div className="meldung ok">Dafür brauchst du in der {plan.pruefung?.art || 'Prüfung'} ungefähr eine {komma(plan.benoetigt, 1)}.</div>}
              <pre className="dokinhalt" style={{ maxHeight: 'none' }}>{plan.plan}</pre>
              <p className="klein">Gespeichert unter „Fächer“ → {planFach.fach} als Lernplan. Ace nutzt ihn ab jetzt beim Üben.</p>
            </>
          )}
        </div>
      )}

      <form className="karte" onSubmit={eintragen}>
        <h2>Note eintragen</h2>
        <div className="raster">
          <div><label htmlFor="nf">Fach</label><input id="nf" list="nf-liste" value={neu.fach} onChange={(e) => setNeu({ ...neu, fach: e.target.value })} placeholder="Fach" required /><datalist id="nf-liste">{d.faecher.map((f) => <option key={f} value={f} />)}</datalist></div>
          <div><label htmlFor="na">Art</label><select id="na" value={neu.art} onChange={(e) => setNeu({ ...neu, art: e.target.value })}>{d.arten.map((a) => <option key={a}>{a}</option>)}</select></div>
          <div><label htmlFor="nn">Note</label><input id="nn" inputMode="decimal" placeholder="1 bis 6" value={neu.note} onChange={(e) => setNeu({ ...neu, note: e.target.value })} required /></div>
          <div><label htmlFor="nd">Datum</label><input id="nd" type="date" value={neu.datum} onChange={(e) => setNeu({ ...neu, datum: e.target.value })} /></div>
        </div>
        <div className="feld"><label htmlFor="nt">Thema (optional)</label><input id="nt" value={neu.thema} onChange={(e) => setNeu({ ...neu, thema: e.target.value })} placeholder="z. B. Terme, Vokabeln L14" /></div>
        <button>Eintragen</button>
        <p className="klein">Tipp: Fotografier die korrigierte Probe und lade sie unter „Fächer“ hoch. Dann geht Ace die Fehler mit {kindId ? 'deinem Kind' : 'dir'} durch.</p>
        {status && <p className="status">{status}</p>}
      </form>

      {d.noten.length > 0 && (
        <div className="karte">
          <h2>Alle Noten</h2>
          <div className="scroll"><table className="noten">
            <thead><tr><th>Datum</th><th>Fach</th><th>Art</th><th>Note</th><th></th></tr></thead>
            <tbody>{d.noten.map((n) => <tr key={n.id}><td>{datum(n.datum)}</td><td>{n.fach}{n.thema ? <span className="klein"><br />{n.thema}</span> : null}</td><td>{n.art}</td><td><span className={`notenchip ${farbe(n.note)}`}>{komma(n.note, n.note % 1 ? 1 : 0)}</span></td><td><button className="x" aria-label="Note löschen" onClick={() => loeschen(n.id)}>✕</button></td></tr>)}</tbody>
          </table></div>
        </div>
      )}
    </>
  );
}
