'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

const STATUS = { offen: 'wartet auf Eltern', erfuellt: 'bekommen', abgelehnt: 'abgelehnt, Punkte zurück' };

/** Familienpunkte: Kind sammelt und löst ein; Eltern legen Belohnungen fest und bestätigen. */
export default function Punkte({ kindId, kindName, serie }) {
  const eltern = !!kindId, q = kindId ? `?kind=${kindId}` : '';
  const [d, setD] = useState(null);
  const [neu, setNeu] = useState({ titel: '', kosten: '' });
  const [bonus, setBonus] = useState({ punkte: '', grund: '' });
  const [status, setStatus] = useState('');
  const laden = () => api(`/api/punkte${q}`).then(setD).catch((e) => setStatus(e.message));
  useEffect(() => { laden(); }, [kindId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <div className="karte"><p className="status">{status || 'Lädt …'}</p></div>;
  const tun = async (body, ok) => { try { await api(`/api/punkte${q}`, body); setStatus(ok || ''); laden(); } catch (e) { setStatus(e.message); } };
  const offen = d.einloesungen.filter((e) => e.status === 'offen');

  return (
    <div className="karte">
      <div className="zeile" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>{eltern ? `Punkte von ${kindName || 'deinem Kind'}` : 'Meine Punkte'}</h2>
        {serie > 0 && <span className="chip gelb">{serie} Tage am Stück</span>}
      </div>
      <div className="punktestand"><span className="zahl">★ {d.stand}</span><span className="klein">heute +{d.heute} · insgesamt gesammelt {d.gesammelt}</span></div>
      {!eltern && <p className="klein">So gibt es Punkte: jeder erledigte Punkt im Tagesplan +10, alles geschafft +30, Note eingetragen +20, alle 5 Tage am Stück +50.</p>}

      {eltern && offen.length > 0 && (
        <div className="meldung laeuft" style={{ display: 'block' }}>
          <b>Wünscht sich:</b>
          {offen.map((e) => <div key={e.id} className="zeile" style={{ justifyContent: 'space-between', marginTop: 6 }}><span>{e.titel} ({e.kosten} Punkte)</span><span className="zeile"><button className="klein-btn" onClick={() => tun({ einloesung: e.id, status: 'erfuellt' }, 'Bestätigt.')}>Erfüllt</button><button className="rand klein-btn" onClick={() => tun({ einloesung: e.id, status: 'abgelehnt' }, 'Abgelehnt, Punkte sind zurück.')}>Ablehnen</button></span></div>)}
        </div>
      )}

      <h3 style={{ marginTop: 16 }}>{eltern ? 'Belohnungen, die ihr anbietet' : 'Das kannst du dir aussuchen'}</h3>
      {d.belohnungen.length === 0 ? <p className="klein">{eltern ? 'Noch keine Belohnungen. Legt gemeinsam fest, was es gibt, z. B. „30 Min. extra Zocken“, „Pizza-Abend“, „Kino mit Freund“.' : 'Deine Eltern haben noch keine Belohnungen eingetragen. Sprich sie an!'}</p> : (
        <ul className="belohnungen">{d.belohnungen.map((b) => (
          <li key={b.id}>
            <span><b>{b.titel}</b> <span className="klein">★ {b.kosten}</span></span>
            {eltern ? <button className="x" aria-label="Belohnung entfernen" onClick={() => tun({ entfernen: b.id })}>✕</button>
              : <button className="klein-btn" disabled={d.stand < b.kosten} onClick={() => tun({ einloesen: b.id }, 'Wunsch ist bei deinen Eltern angekommen!')}>{d.stand < b.kosten ? `noch ${b.kosten - d.stand}` : 'Einlösen'}</button>}
          </li>))}</ul>
      )}
      {eltern && (
        <>
          <div className="zeile" style={{ marginTop: 8 }}>
            <input value={neu.titel} onChange={(e) => setNeu({ ...neu, titel: e.target.value })} placeholder="Belohnung, z. B. Pizza-Abend" aria-label="Belohnung" style={{ flex: 2 }} />
            <input value={neu.kosten} onChange={(e) => setNeu({ ...neu, kosten: e.target.value.replace(/\D/g, '') })} placeholder="Punkte" inputMode="numeric" aria-label="Punkte" style={{ width: 90 }} />
            <button className="klein-btn" disabled={!neu.titel || !neu.kosten} onClick={() => { tun({ belohnung: neu }, 'Belohnung angelegt.'); setNeu({ titel: '', kosten: '' }); }}>Anlegen</button>
          </div>
          <p className="klein">Zur Orientierung: Ein voller Lerntag bringt etwa 100 Punkte.</p>
          <h3 style={{ marginTop: 14 }}>Extrapunkte vergeben</h3>
          <div className="zeile">
            <input value={bonus.grund} onChange={(e) => setBonus({ ...bonus, grund: e.target.value })} placeholder="Wofür? z. B. Zimmer aufgeräumt" aria-label="Grund" style={{ flex: 2 }} />
            <input value={bonus.punkte} onChange={(e) => setBonus({ ...bonus, punkte: e.target.value.replace(/\D/g, '') })} placeholder="Punkte" inputMode="numeric" aria-label="Extrapunkte" style={{ width: 90 }} />
            <button className="klein-btn" disabled={!bonus.punkte} onClick={() => { tun({ bonus }, 'Extrapunkte vergeben.'); setBonus({ punkte: '', grund: '' }); }}>Vergeben</button>
          </div>
        </>
      )}
      {!eltern && d.einloesungen.length > 0 && (
        <><h3 style={{ marginTop: 14 }}>Meine Wünsche</h3><ul className="belohnungen">{d.einloesungen.map((e) => <li key={e.id}><span>{e.titel}</span><span className="klein">{STATUS[e.status]}</span></li>)}</ul></>
      )}
      <details style={{ marginTop: 12 }}><summary>Letzte Punkte</summary>
        <ul className="belohnungen">{d.verlauf.map((v, i) => <li key={i}><span>{v.text}</span><span className="klein">+{v.punkte} · {v.tag.split('-').reverse().slice(0, 2).join('.')}.</span></li>)}</ul>
      </details>
      {status && <p className="status">{status}</p>}
    </div>
  );
}
