'use client';
import { useState } from 'react';

const TAGE = [['Mo', 'Montag'], ['Di', 'Dienstag'], ['Mi', 'Mittwoch'], ['Do', 'Donnerstag'], ['Fr', 'Freitag']];
const kurz = (wt) => (TAGE.find(([, l]) => l === wt) || [''])[0];
const datum = (iso) => iso ? iso.split('-').reverse().slice(0, 2).join('.') + '.' : '';

/** Stundenplan für das Kind: nächster Schultag groß, Woche zum Aufklappen. */
export default function Stundenplan({ plan = {}, naechster, heute, onVorbereiten }) {
  const [woche, setWoche] = useState(false);
  const hatPlan = TAGE.some(([k]) => (plan[k] || []).some(Boolean));
  if (!hatPlan) return null;
  const nk = kurz(naechster?.wt), hk = heute?.frei ? '' : kurz(heute?.wt);
  const stunden = Math.max(...TAGE.map(([k]) => (plan[k] || []).length), 0);
  const zeilen = Array.from({ length: stunden }, (_, i) => i).filter((i) => TAGE.some(([k]) => (plan[k] || [])[i]));
  const morgen = (plan[nk] || []).map((f, i) => ({ f, i })).filter((x) => x.f);
  // Doppelstunden zusammenfassen
  const bloecke = [];
  for (const x of morgen) { const l = bloecke[bloecke.length - 1]; if (l && l.f === x.f && l.bis === x.i - 1) l.bis = x.i; else bloecke.push({ f: x.f, von: x.i, bis: x.i }); }
  return (
    <div className="karte">
      <h2>Mein Stundenplan</h2>
      {naechster?.tag && (
        <>
          <p className="hinweis" style={{ marginTop: 0 }}>Nächster Schultag: <b>{naechster.wt}, {datum(naechster.tag)}</b></p>
          <ol className="morgenplan">
            {bloecke.map((b, i) => <li key={i}><span className="std">{b.von + 1}.{b.bis > b.von ? `–${b.bis + 1}.` : ''}</span> <b>{b.f}</b></li>)}
          </ol>
          {onVorbereiten && <button className="klein-btn" onClick={onVorbereiten}>Mit Ace vorbereiten</button>}
        </>
      )}
      <button className="rand klein-btn" style={{ marginLeft: 8 }} aria-expanded={woche} onClick={() => setWoche(!woche)}>{woche ? 'Woche zuklappen' : 'Ganze Woche'}</button>
      {woche && (
        <div className="scroll" style={{ marginTop: 10 }}>
          <table className="noten stundentabelle">
            <thead><tr><th>Std.</th>{TAGE.map(([k]) => <th key={k} className={k === nk ? 'markiert' : k === hk ? 'heute' : ''}>{k}{k === nk ? ' ★' : ''}</th>)}</tr></thead>
            <tbody>{zeilen.map((i) => <tr key={i}><td>{i + 1}.</td>{TAGE.map(([k]) => <td key={k} className={k === nk ? 'markiert' : k === hk ? 'heute' : ''}>{(plan[k] || [])[i] || ''}</td>)}</tr>)}</tbody>
          </table>
          <p className="klein">★ = nächster Schultag</p>
        </div>
      )}
    </div>
  );
}
