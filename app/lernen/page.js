'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import AceFigur from '@/components/AceFigur';
import FokusTimer from '@/components/FokusTimer';
import { Wochenziel, WoSindWir, Reflexion } from '@/components/Verantwortung';
import Faecher from '@/components/Faecher';
import Stundenplan from '@/components/Stundenplan';
import HausaufgabenCheck from '@/components/HausaufgabenCheck';
import TagesDateien from '@/components/TagesDateien';
import Erfolge from '@/components/Erfolge';
import Lerntyp from '@/components/Lerntyp';
import { TECHNIKEN } from '@/lib/techniken';
import { dateienVorbereiten, istPdf, ANNEHMEN } from '@/lib/dateien';

const SCHNELL = [
  ['Stoff von heute', 'Lass uns den Stoff von heute durchgehen. Frag mich ab, immer nur eine Frage.'],
  ['Erklär-Check', 'Ich erkläre dir jetzt ein Thema von heute in eigenen Worten. Sag mir danach ehrlich, wo meine Lücken sind.'],
  ['Anschaulicher erklären', 'Das habe ich noch nicht richtig verstanden. Kannst du es mir von Grund auf und anschaulicher erklären?'],
  ['Rechenaufgabe', 'Ich habe eine Rechenaufgabe. Ich versuche sie zuerst selbst, hilf mir nur mit kleinen Hinweisen, bis ich den Weg selbst erklären kann.'],
  ['Text-Feedback', 'Ich habe einen Text geschrieben. Gib mir ehrliches Feedback, was für eine bessere Note fehlt, aber schreib ihn nicht für mich um.'],
  ['Vokabeln abfragen', 'Frag mich meine Vokabeln ab.', true],
  ['Sprechtraining', 'Lass uns meine Vokabeln als Sprechtraining üben: Ich antworte laut in der Fremdsprache.', true],
  ['Merktechnik finden', 'Ich muss mir etwas merken. Frag mich, was es ist, und such mit mir die passende Merktechnik.'],
  ['Hausaufgaben-Check', 'Lass uns meine Hausaufgaben checken.'],
  ['Prüfungstraining', 'Prüfungstraining starten.'],
  ['Prüfungsplan', 'Hilf mir, mich auf meine nächste Prüfung vorzubereiten. Mach mit mir einen Plan bis zum Termin und fang gleich mit dem ersten Stück an.'],
  ['Aufgabenreise', 'Plane mit mir eine Aufgabenreise für heute.'],
  ['Fit für morgen', 'Bereite mich auf den nächsten Schultag vor.']
];

const kurz = (iso) => { const [, m, t] = iso.split('-'); return `${Number(t)}.${Number(m)}.`; };
const plus1 = (iso) => { const [y, m, t] = iso.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, t + 1)); return x.toISOString().slice(0, 10); };

function verkleinern(datei) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/jpeg', 0.82).split(',')[1]);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => ok(null);
    img.src = URL.createObjectURL(datei);
  });
}

export default function Lernen() {
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('heute');
  const [auftrag, setAuftrag] = useState(null);
  const [vokFach, setVokFach] = useState('');
  const [fehler, setFehler] = useState('');
  const laden = useCallback(() => api('/api/lernen/heute').then(setD).catch((e) => { if (e.status === 401) location.href = '/kind'; else setFehler(e.message); }), []);
  useEffect(() => { laden(); }, [laden]);
  async function abmelden() { await api('/api/abmelden', {}); location.href = '/kind'; }

  return (
    <div className={tab === 'heute' ? 'breit' : ''}>
      <header className="kopf">
        <div className="kopf-in"><span className="marke">Ace<span className="ml" aria-hidden="true"></span> {d && <small>mit {d.name}</small>}</span><button className="rand" style={{ color: 'inherit', borderColor: 'currentColor', minHeight: 36, padding: '4px 12px' }} onClick={abmelden}>Abmelden</button></div>
        <nav className="tabs">
          <button className={tab === 'heute' ? 'an' : ''} onClick={() => setTab('heute')}>Heute</button>
          <button className={tab === 'vok' ? 'an' : ''} onClick={() => setTab('vok')}>Vokabeln{d?.faellig ? ` (${d.faellig})` : ''}</button>
          <button className={tab === 'faecher' ? 'an' : ''} onClick={() => setTab('faecher')}>Fächer</button>
          <button className={tab === 'erfolge' ? 'an' : ''} onClick={() => setTab('erfolge')}>Erfolge{d?.punkte ? ` ★${d.punkte.stand}` : ''}</button>
          <button className={tab === 'tech' ? 'an' : ''} onClick={() => setTab('tech')}>Tricks</button>
        </nav>
      </header>
      <main className="haupt">
        {fehler && <p className="fehler">{fehler}</p>}
        {!d ? <p className="status">Lädt …</p> : tab === 'heute' ? <Heute d={d} neuLaden={laden} auftrag={auftrag} auftragErledigt={() => setAuftrag(null)} zuVokabeln={(f) => { setVokFach(f || ''); setTab('vok'); }} /> : tab === 'vok' ? <Vokabeln neuLaden={laden} startFach={vokFach} /> : tab === 'faecher' ? <Faecher ueben={async (x) => { try { const r = await api('/api/lernen/ueben', { id: x.id }); setAuftrag(`Ich möchte mit meiner Unterlage „${r.titel}“ üben. Schau sie dir an und fang mit mir an: erst kurz, worum es geht, dann eine Aufgabe oder Frage nach der anderen.`); setTab('heute'); } catch (e) { setFehler(e.message); } }} /> : tab === 'erfolge' ? <Erfolge serie={d.serie} /> : <><Lerntyp vorher={d.lerntyp} /><Techniken los={(t) => { setAuftrag(t); setTab('heute'); }} /></>}
      </main>
    </div>
  );
}

function Heute({ d, neuLaden, auftrag, auftragErledigt, zuVokabeln }) {
  const [plan, setPlan] = useState(d.tagesplan);
  useEffect(() => { setPlan(d.tagesplan); }, [d.tagesplan]);
  const [planStatus, setPlanStatus] = useState('');
  const [aufgeklappt, setAufgeklappt] = useState(null);
  const ausarbeiten = useCallback(async (neu) => {
    setPlanStatus('Ace arbeitet deinen Plan aus …');
    try { const r = await api('/api/lernen/anleitung', neu ? { neu: true } : {}); setPlan(r.tagesplan); setPlanStatus(''); }
    catch (e) { setPlanStatus(e.message); }
  }, []);
  const hatAnleitung = (plan?.liste || []).some((x) => x.schritte?.length);
  useEffect(() => { if (plan && !hatAnleitung && !planStatus) ausarbeiten(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function abhaken(id, wert) {
    setPlan((p) => ({ ...p, liste: p.liste.map((x) => x.id === id ? { ...x, erledigt: wert } : x) }));
    try { const r = await api('/api/lernen/aufgabe', { id, wert }); setPlan(r.tagesplan); } catch {}
  }
  const [analyse, setAnalyse] = useState(d.lerntag.analyse);
  const [erledigt, setErledigt] = useState(d.lerntag.erledigt || {});
  const [chat, setChat] = useState(d.lerntag.chat || []);
  const [abschluss, setAbschluss] = useState(d.lerntag.abschluss);
  const [fotos, setFotos] = useState([]);
  const [fotoStatus, setFotoStatus] = useState('');
  const [text, setText] = useState('');
  const [beschaeftigt, setBeschaeftigt] = useState(false);
  const [chatStatus, setChatStatus] = useState('');
  const [vorlesen, setVorlesen] = useState(false);
  const [spricht, setSpricht] = useState(false);
  const [hoert, setHoert] = useState(false);
  const [importiert, setImportiert] = useState('');
  const [matStatus, setMatStatus] = useState('');
  async function materialHoch(dateien) {
    const fs = [...dateien].slice(0, 4); if (!fs.length) return;
    setMatStatus('Ace liest dein Material …');
    try {
      if (fs.length > 4) setMatStatus(`Ace liest die ersten 4 von ${fs.length}. Die restlichen bitte danach – oder im Tab „Fächer“ hochladen, dort gehen beliebig viele.`);
      const inhalt = await dateienVorbereiten(fs, { maxDateien: 4, fortschritt: setMatStatus });
      setMatStatus('Ace liest dein Material …');
      const r = await api('/api/lernen/material', inhalt);
      setMatStatus(`Gelesen: ${r.titel}`);
      senden(`Ich habe dir Material hochgeladen: ${r.titel}.`);
    } catch (e) { setMatStatus(e.message); }
  }
  const chatRef = useRef(null);
  const erkennung = useRef(null);
  const kannSprechen = typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const kannVorlesen = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => { if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight; }, [chat, abschluss]);
  useEffect(() => {
    if (!auftrag) return;
    auftragErledigt();
    setTimeout(() => { chatRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); senden(auftrag); }, 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auftrag]);

  function sag(t) {
    if (!vorlesen || !kannVorlesen) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'de-DE';
    const stimme = speechSynthesis.getVoices().find((v) => v.lang?.startsWith('de'));
    if (stimme) u.voice = stimme;
    u.onstart = () => setSpricht(true); u.onend = u.onerror = () => setSpricht(false);
    speechSynthesis.speak(u);
  }

  async function auswerten() {
    setFotoStatus('Ace liest dein Heft …');
    try {
      const inhalt = await dateienVorbereiten(fotos, { fortschritt: setFotoStatus });
      setFotoStatus('Ace liest dein Heft …');
      const r = await api('/api/lernen/analyse', inhalt);
      setAnalyse(r.analyse); setErledigt({}); setFotoStatus('Fertig! Ace passt jetzt deinen Plan an.'); ausarbeiten();
      if (!chat.length) senden('Ich habe meine Fotos hochgeladen. Lass uns anfangen.');
    } catch (e) { setFotoStatus(e.message); }
  }

  async function senden(eingabe, vokabelModus) {
    const t = (eingabe ?? text).trim();
    if (!t || beschaeftigt) return;
    if (eingabe === undefined) setText('');
    setBeschaeftigt(true); setChatStatus('');
    setChat((c) => [...c, { role: 'user', content: t }, { role: 'assistant', content: '…' }]);
    try {
      const r = await fetch('/api/lernen/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: t, vokabelModus: !!vokabelModus }) });
      if (r.status === 401) { location.href = '/kind'; return; }
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).fehler || 'Ace ist gerade nicht erreichbar.');
      const leser = r.body.getReader(); const dec = new TextDecoder(); let antwort = '';
      for (;;) {
        const { done, value } = await leser.read(); if (done) break;
        antwort += dec.decode(value, { stream: true });
        setChat((c) => [...c.slice(0, -1), { role: 'assistant', content: antwort }]);
      }
      sag(antwort);
    } catch (e) {
      setChat((c) => c.slice(0, -2)); setChatStatus(e.message);
    }
    setBeschaeftigt(false);
  }

  function mikro() {
    if (hoert) { erkennung.current?.stop(); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new SR(); r.lang = 'de-DE'; r.interimResults = false; r.continuous = false;
    r.onresult = (e) => setText((t) => (t + ' ' + Array.from(e.results).map((x) => x[0].transcript).join(' ')).trim());
    r.onend = () => setHoert(false); r.onerror = () => setHoert(false);
    erkennung.current = r; setHoert(true); r.start();
  }

  const [reflektieren, setReflektieren] = useState(false);
  async function abschliessen(reflexion) {
    setReflektieren(false); setChatStatus('Ace fasst zusammen …');
    try { const r = await api('/api/lernen/abschluss', reflexion ? { reflexion } : {}); setAbschluss(r.abschluss); setChatStatus('Gespeichert. Bis morgen!'); sag(r.abschluss.zusammenfassung || ''); }
    catch (e) { setChatStatus(e.message); }
  }

  async function haken(i, v) { setErledigt((x) => ({ ...x, [i]: v })); await api('/api/lernen/erledigt', { index: i, wert: v }).catch(() => {}); neuLaden(); }
  async function vokabelnUebernehmen(liste) {
    try { const r = await api('/api/vokabeln', { liste }); setImportiert(`${r.neu} neue Vokabeln übernommen`); neuLaden(); } catch (e) { setImportiert(e.message); }
  }

  const vk = (analyse?.vokabeln || []).filter((v) => v.wort && v.bedeutung);
  const morgen = d.naechster.wt;
  return (
    <>
      <div className="heute-raster">
        <aside className="seitenleiste" aria-label="Aufgaben, Plan und Stundenplan">
      {!d.heute.frei && <HausaufgabenCheck faecher={d.heute.faecher} start={d.hausaufgaben} naechster={d.naechster?.tag} onPlan={(r) => { if (r.tagesplan) setPlan(r.tagesplan); }} />}

      {plan && (
        <div className="karte plan-karte">
          <div className="zeile" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>Dein Tagesplan</h2>
            <span className="chip gelb">{plan.erledigt} / {plan.gesamt}</span>
          </div>
          <div className="fortschritt"><span style={{ width: `${plan.gesamt ? Math.round(plan.erledigt / plan.gesamt * 100) : 0}%` }} /></div>
          <TagesDateien neu={analyse} />
          {plan.erledigt === plan.gesamt ? <p className="hinweis" style={{ margin: '6px 0 0' }}>Alles geschafft für heute. Stark!</p>
            : <p className="hinweis" style={{ margin: '6px 0 0' }}>Tipp auf einen Punkt, dann siehst du genau, was du tun sollst.</p>}
          {planStatus && <div className={`meldung ${planStatus.startsWith('Ace arbeitet') ? 'laeuft' : 'fehler'}`}>{planStatus.startsWith('Ace arbeitet') && <span className="kreisel" aria-hidden="true" />}{planStatus}</div>}
          <ul className="plan plan-anl">
            {plan.liste.map((x) => (
              <li key={x.id} className={x.erledigt ? 'fertig' : ''}>
                <label>
                  <input type="checkbox" checked={!!x.erledigt} disabled={x.auto} onChange={(e) => abhaken(x.id, e.target.checked)} aria-label={x.titel} />
                  <span><b>{x.titel}</b>{x.hinweis ? <span className="klein"> · {x.hinweis}</span> : null}{x.auto ? <span className="klein"> · hakt sich selbst ab</span> : null}</span>
                </label>
                {(x.schritte?.length || x.faecher?.length) ? <button className="rand klein-btn" aria-expanded={aufgeklappt === x.id} onClick={() => setAufgeklappt(aufgeklappt === x.id ? null : x.id)}>{aufgeklappt === x.id ? 'Zu' : 'So geht’s'}</button> : null}
                {!x.erledigt && x.id.startsWith('vok-') && <button className="rand klein-btn" onClick={() => zuVokabeln(x.vokabelFach)}>Los</button>}
                {!x.erledigt && x.auftrag && !x.id.startsWith('vok-') && <button className="rand klein-btn" disabled={beschaeftigt} onClick={() => { chatRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); senden(x.auftrag); }}>Mit Ace</button>}
                {!x.erledigt && x.id === 'heft' && <button className="rand klein-btn" onClick={() => document.getElementById('fotos-karte')?.scrollIntoView({ behavior: 'smooth' })}>Los</button>}
                {aufgeklappt === x.id && (
                  <div className="anleitung">
                    {x.schritte?.length > 0 && <ol>{x.schritte.map((st, i) => <li key={i}>{st}</li>)}</ol>}
                    {x.faecher?.length > 0 && <div className="morgenfaecher">{x.faecher.map((f, i) => (
                      <div key={i} className="mf"><b>{f.fach}</b>{f.letzteStunde && f.letzteStunde !== 'unbekannt' ? <span className="klein"> · Letzte Stunde: {f.letzteStunde}</span> : null}<div>{f.aufgabe}</div></div>
                    ))}</div>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Stundenplan plan={d.stundenplan} naechster={d.naechster} heute={d.heute} onVorbereiten={() => { document.getElementById('chat-karte')?.scrollIntoView({ behavior: 'smooth' }); senden('Bereite mich auf den nächsten Schultag vor. Geh mit mir jedes Fach durch: Was war in der letzten Stunde dran, was soll ich mir nochmal durchlesen oder wiederholen, was muss in die Tasche?'); }} />

      <Wochenziel d={d} />

        </aside>
        <div className="arbeitsflaeche">
          <button className="zum-chat" onClick={() => document.getElementById('chat-karte')?.scrollIntoView({ behavior: 'smooth' })}>Zum Ace-Chat</button>
      <div className={`hero${spricht ? ' spricht' : ''}`}>
        <AceFigur />
        <div>
          <div className="blase"><b>Ace</b>{d.heute.frei
            ? <>Hi {d.name}! Heute ist schulfrei ({d.heute.frei.name}). Wenn du magst, machen wir eine kurze, lockere Runde: Vokabeln oder ein Thema, das noch wackelt. Erholung zählt aber auch.</>
            : <>Hi {d.name}! {d.hausaufgaben ? `Noch ${plan ? plan.gesamt - plan.erledigt : ''} Punkte auf deinem Plan. Von oben nach unten, los geht’s!` : 'Zuerst der Hausaufgaben-Check, dann arbeitest du deinen Plan von oben nach unten ab.'}</>}</div>
          <div className="chips"><span className="chip gelb">Heute, {d.heute.wt}</span>{d.heute.frei && <span className="chip">{d.heute.frei.name}{d.heute.frei.bis ? ` bis ${kurz(d.heute.frei.bis)}` : ''}</span>}{d.punkte && <span className="chip">★ {d.punkte.stand} Punkte</span>}{d.serie > 0 && <span className="chip">{d.serie} Tage am Stück</span>}</div>
          {!d.heute.frei && d.ferien && d.ferienInTagen <= 21 && <div className="chips"><span className="chip" style={{ background: 'var(--blue)', color: 'var(--blueInk)' }}>{d.ferien.name} {d.ferienInTagen === 1 ? 'ab morgen' : `in ${d.ferienInTagen} Tagen`}</span></div>}
          {(d.pruefungen || []).length > 0 && <div className="chips">{d.pruefungen.map((x, i) => <span key={i} className="chip" style={{ background: 'var(--red)', color: '#fff' }}>{x.fach} {x.art || 'Prüfung'} {x.inTagen === 0 ? 'heute' : x.inTagen === 1 ? 'morgen' : `in ${x.inTagen} Tagen`}</span>)}</div>}

        </div>
      </div>

      <div className="karte" id="chat-karte">
        <h2>Mit Ace lernen</h2>
        <p className="hinweis">Tipp auf einen Schritt oder schreib bzw. sprich einfach los. Deine Eltern können sehen, woran du mit Ace arbeitest.</p>
        <div className="schnell">{SCHNELL.map(([l, t, v]) => <button key={l} className="gelb" disabled={beschaeftigt} onClick={() => senden(t, v)}>{l}</button>)}</div>
        <div className="chat" ref={chatRef} aria-live="polite">
          {chat.map((m, i) => <div key={i} className={`nachricht ${m.role === 'user' ? 'kind-n' : 'ace-n'}`}>{m.content}</div>)}
          {abschluss && <div className="nachricht ace-n"><b>Heute geschafft</b>{'\n'}{abschluss.zusammenfassung}{'\n\n'}Gut lief: {abschluss.gut}{'\n'}Noch üben: {abschluss.ueben}</div>}
        </div>
        <div className="senden">
          <textarea value={text} placeholder="Deine Antwort …" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); senden(); } }} />
          {kannSprechen && <button className={`mikro${hoert ? ' an' : ''}`} onClick={mikro} aria-label={hoert ? 'Zuhören beenden' : 'Sprechen'}>{hoert ? 'Stopp' : 'Mikro'}</button>}
          <button disabled={beschaeftigt} onClick={() => senden()}>Senden</button>
        </div>
        <div className="zeile" style={{ marginTop: 10 }}>
          {kannVorlesen && <button className="rand" onClick={() => { if (vorlesen) speechSynthesis.cancel(); setVorlesen(!vorlesen); }}>Vorlesen: {vorlesen ? 'an' : 'aus'}</button>}
          <label className="btn rand" style={{ display: 'inline-flex', alignItems: 'center', border: '2px solid var(--blue)', color: 'var(--blue)', background: 'transparent', borderRadius: 12, padding: '8px 14px', fontWeight: 800, cursor: 'pointer', minHeight: 44 }}>Material-Foto<input type="file" accept={ANNEHMEN} multiple hidden onChange={(e) => { materialHoch(e.target.files); e.target.value = ''; }} /></label>
          <button className="rand" disabled={chat.length < 2 || beschaeftigt || reflektieren} onClick={() => setReflektieren(true)}>Sitzung abschließen</button>
          <span className="status">{chatStatus || matStatus}</span>
        </div>
        {reflektieren && <Reflexion faecher={[...(analyse?.faecher || []).map((f) => f.fach), ...(d.heute.faecher || [])]} beschaeftigt={beschaeftigt} onFertig={abschliessen} abbrechen={() => setReflektieren(false)} />}
      </div>
      <div className="karte" id="fotos-karte">
        <h2>Heftfotos von heute</h2>
        <p className="hinweis">Alle Hefteinträge von heute und die Seite im Hausaufgabenheft, bis zu 6 Fotos. Ace liest sie aus und hebt die Originale auf, du findest sie oben im Tagesplan.</p>
        <label className="ablage">Fotos aufnehmen oder auswählen<input type="file" accept={ANNEHMEN} multiple onChange={(e) => { const alle = [...e.target.files]; setFotos(alle.slice(0, 6)); setFotoStatus(alle.length > 6 ? `Du hast ${alle.length} Fotos gewählt. Ace nimmt 6 pro Durchgang: erst diese 6 auswerten, dann die restlichen ${alle.length - 6}.` : ''); }} /></label>
        <div className="vorschau">{fotos.map((f, i) => istPdf(f) ? <span key={i} className="pdfchip">PDF: {f.name}</span> : <img key={i} src={URL.createObjectURL(f)} alt={`Foto ${i + 1}`} />)}</div>
        <div className="zeile"><button disabled={!fotos.length || fotoStatus === 'Ace liest dein Heft …' || fotoStatus.startsWith('Lade ')} onClick={auswerten}>Fotos auswerten</button><span className="status">{fotoStatus}</span></div>
        {analyse && (
          <>
            {(analyse.faecher || []).map((f, i) => (
              <div className="fach" key={i}><h3>{f.fach}: {f.thema}</h3><ul>{(f.kernpunkte || []).map((k, j) => <li key={j}>{k}</li>)}{(f.offen || []).map((k, j) => <li key={'o' + j} className="offen">{k}</li>)}</ul></div>
            ))}
            {(analyse.hausaufgaben || []).length > 0 && (
              <><h3>Hausaufgaben</h3><div className="ha">{analyse.hausaufgaben.map((h, i) => (
                <label key={i}><input type="checkbox" checked={!!erledigt[i]} onChange={(e) => haken(i, e.target.checked)} /><span><b>{h.fach}</b> {h.aufgabe}{h.bis ? <span className="klein"> bis {h.bis}</span> : null}</span></label>
              ))}</div></>
            )}
            {vk.length > 0 && <div className="zeile" style={{ marginTop: 12 }}><button className="rand" disabled={!!importiert} onClick={() => vokabelnUebernehmen(vk)}>{importiert || `${vk.length} Vokabeln in den Karteikasten`}</button></div>}
            {(analyse.unleserlich || []).filter(Boolean).length > 0 && <p className="klein">Nicht sicher lesbar: {analyse.unleserlich.filter(Boolean).join('; ')}</p>}
          </>
        )}
      </div>

      <FokusTimer minuten={d.fokus?.minuten || 25} runden={d.fokus?.runden || 0} />

      <WoSindWir buecher={d.buecher} />

        </div>
      </div>
    </>
  );
}

function Vokabeln({ neuLaden, startFach }) {
  const [liste, setListe] = useState(null);
  const [heute, setHeute] = useState('');
  const [fach, setFach] = useState('');
  const [richtung, setRichtung] = useState(0);
  const [offen, setOffen] = useState(false);
  const [neu, setNeu] = useState({ fach: '', wort: '', bedeutung: '' });
  const [fehler, setFehler] = useState('');
  const [merkStatus, setMerkStatus] = useState('');
  const [eigene, setEigene] = useState(null);
  const [regeln, setRegeln] = useState([]);
  const [modus, setModus] = useState('liste');
  const [verdeckt, setVerdeckt] = useState(''); // '', 'de', 'fremd'
  const [aufgedeckt, setAufgedeckt] = useState({});
  const laden = useCallback(() => api('/api/vokabeln').then((r) => {
    setListe(r.vokabeln); setHeute(r.heute); setRegeln(r.regeln || []);
    if (startFach) { const f = [...new Set(r.vokabeln.map((v) => v.fach))].find((x) => (x || '').toLowerCase().startsWith(startFach.toLowerCase().slice(0, 3))); if (f) setFach(f); }
  }).catch((e) => setFehler(e.message)), []);
  useEffect(() => { laden(); }, [laden]);
  if (!liste) return <p className="status">{fehler || 'Lädt …'}</p>;

  const faecher = [...new Set(liste.map((v) => v.fach).filter(Boolean))].sort();
  const faellig = liste.filter((v) => v.faellig <= heute && (!fach || v.fach === fach));
  const karte = faellig[0];
  const regel = (f) => regeln.filter((x) => !x.fach || (f || '').toLowerCase().startsWith(x.fach.toLowerCase().slice(0, 3))).map((x) => x.regel).join(' ');
  const istLatein = (neu.fach || '').toLowerCase().startsWith('lat');

  async function bewerten(gewusst) {
    const r = await api('/api/vokabeln/bewerten', { id: karte.id, gewusst });
    setListe((l) => { const rest = l.filter((v) => v.id !== karte.id); const v = { ...karte, ...r }; return gewusst ? [...rest, v] : [...rest, v]; });
    setOffen(false); setEigene(null); setMerkStatus(''); if (gewusst) neuLaden();
  }
  async function merkhilfe(text) {
    setMerkStatus(text === undefined ? 'Ace überlegt …' : '');
    try {
      const r = await api('/api/vokabeln/merkhilfe', text === undefined ? { id: karte.id } : { id: karte.id, text });
      setListe((l) => l.map((v) => (v.id === karte.id ? { ...v, merkhilfe: r.merkhilfe } : v))); setMerkStatus(''); setEigene(null);
    } catch (e) { setMerkStatus(e.message); }
  }
  async function hinzufuegen(e) {
    e.preventDefault(); if (!neu.wort.trim() || !neu.bedeutung.trim()) return;
    await api('/api/vokabeln', { liste: [neu] }); setNeu({ ...neu, wort: '', bedeutung: '' }); laden(); neuLaden();
  }
  async function loeschen(id) { await api(`/api/vokabeln?id=${id}`, null, 'DELETE'); setListe((l) => l.filter((v) => v.id !== id)); neuLaden(); }

  const imFach = liste.filter((v) => !fach || v.fach === fach);
  const heuteDran = imFach.filter((v) => v.faellig <= heute), spaeter = imFach.filter((v) => v.faellig > heute).sort((a, b) => a.faellig.localeCompare(b.faellig));
  const zeile = (v) => {
    const auf = aufgedeckt[v.id];
    const zelle = (seite, text) => verdeckt === seite && !auf ? <button className="link verdeckt" onClick={() => setAufgedeckt((a) => ({ ...a, [v.id]: true }))}>antippen</button> : text;
    return <tr key={v.id}><td><b>{zelle('fremd', v.wort)}</b></td><td>{zelle('de', v.bedeutung)}</td></tr>;
  };
  const umschalter = (
    <div className="segment" role="tablist">
      <button role="tab" aria-selected={modus === 'liste'} className={modus === 'liste' ? 'an' : ''} onClick={() => setModus('liste')}>1. Liste lernen</button>
      <button role="tab" aria-selected={modus === 'karten'} className={modus === 'karten' ? 'an' : ''} onClick={() => setModus('karten')}>2. Karteikarten</button>
    </div>
  );
  if (modus === 'liste') return (
    <div className="karte">
      {umschalter}
      <h2 style={{ marginTop: 12 }}>Erst die Liste</h2>
      <p className="hinweis">Lies dir die Vokabeln von heute in Ruhe durch, laut und mit allen Formen. Dann deck eine Seite ab und prüf dich selbst. Wenn es sitzt: weiter zu den Karteikarten.</p>
      <div className="zeile" style={{ marginBottom: 10 }}>
        <select value={fach} onChange={(e) => setFach(e.target.value)} style={{ maxWidth: 200 }}><option value="">Alle Fächer</option>{faecher.map((f) => <option key={f}>{f}</option>)}</select>
        <select value={verdeckt} onChange={(e) => { setVerdeckt(e.target.value); setAufgedeckt({}); }} style={{ maxWidth: 220 }} aria-label="Seite abdecken">
          <option value="">Nichts abdecken</option><option value="de">Deutsch abdecken</option><option value="fremd">Fremdsprache abdecken</option>
        </select>
      </div>
      <h3>Heute dran ({heuteDran.length})</h3>
      {heuteDran.length ? <div className="scroll"><table className="noten voktabelle"><tbody>{heuteDran.map(zeile)}</tbody></table></div> : <p className="klein">Heute ist nichts fällig.</p>}
      {heuteDran.length > 0 && <button style={{ marginTop: 12 }} onClick={() => setModus('karten')}>Ich kann sie: weiter zu den Karteikarten</button>}
      {spaeter.length > 0 && (
        <details style={{ marginTop: 16 }}><summary>Alle anderen Vokabeln ({spaeter.length})</summary>
          <div className="scroll"><table className="noten voktabelle"><tbody>{spaeter.map(zeile)}</tbody></table></div>
        </details>
      )}
    </div>
  );
  return (
    <>
      <div className="karte">
        {umschalter}
        <h2 style={{ marginTop: 12 }}>Karteikasten</h2>
        <p className="hinweis">Gewusste Wörter kommen erst nach 1, 2, 4, 7 und 14 Tagen wieder. Nicht gewusste gleich nochmal.</p>
        <div className="zeile" style={{ marginBottom: 12 }}>
          <select value={fach} onChange={(e) => { setFach(e.target.value); setOffen(false); }} style={{ maxWidth: 200 }}><option value="">Alle Fächer</option>{faecher.map((f) => <option key={f}>{f}</option>)}</select>
          <button className="rand" onClick={() => { setRichtung(1 - richtung); setOffen(false); }}>{richtung ? 'Deutsch → Fremdsprache' : 'Fremdsprache → Deutsch'}</button>
        </div>
        <div className="vkarte">
          <div className="klein">{faellig.length ? `${faellig.length} fällig` : ''}</div>
          <div className="vwort">{karte ? (richtung ? karte.bedeutung : karte.wort) : 'Alles gelernt für heute!'}</div>
          {karte && regel(karte.fach) && !offen && <div className="klein vregel">Denk dran: {regel(karte.fach)}</div>}
          <div className="vantwort">{karte && offen ? (richtung ? karte.wort : karte.bedeutung) : ''}</div>
          {karte && offen && (
            <div className="merk">
              {karte.merkhilfe ? <><b>Merkhilfe:</b> {karte.merkhilfe}</> : <span className="klein">Noch keine Merkhilfe. Am besten wirkt ein Bild, das du dir selbst ausdenkst.</span>}
              {eigene !== null ? (
                <div className="zeile" style={{ marginTop: 8 }}><input value={eigene} onChange={(e) => setEigene(e.target.value)} placeholder="Dein Bild oder Merksatz" /><button onClick={() => merkhilfe(eigene)}>Speichern</button></div>
              ) : (
                <div className="zeile" style={{ marginTop: 8 }}><button className="rand" onClick={() => setEigene(karte.merkhilfe || '')}>Eigene Merkhilfe</button><button className="rand" onClick={() => merkhilfe()}>Ace fragen</button></div>
              )}
              {merkStatus && <p className="klein" style={{ margin: '6px 0 0' }}>{merkStatus}</p>}
            </div>
          )}
          {karte && <div className="kaesten">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={karte.kasten >= i ? 'voll' : ''} />)}</div>}
          {karte && <div className="zeile" style={{ justifyContent: 'center', marginTop: 16 }}>
            {!offen ? <button onClick={() => setOffen(true)}>Aufdecken</button> : <><button className="rot" onClick={() => bewerten(false)}>Nochmal</button><button onClick={() => bewerten(true)}>Gewusst</button></>}
          </div>}
        </div>
      </div>
      <form className="karte" onSubmit={hinzufuegen}>
        <h2>Neue Vokabel</h2>
        <div className="raster">
          <div><label htmlFor="nf">Fach</label><input id="nf" value={neu.fach} placeholder="Englisch" onChange={(e) => setNeu({ ...neu, fach: e.target.value })} /></div>
          <div><label htmlFor="nw">Wort</label><input id="nw" value={neu.wort} placeholder={istLatein ? 'vertere, verto, verti, versum' : 'to borrow'} onChange={(e) => setNeu({ ...neu, wort: e.target.value })} /></div>
          <div><label htmlFor="nb">Bedeutung</label><input id="nb" value={neu.bedeutung} placeholder={istLatein ? 'drehen, wenden' : 'ausleihen'} onChange={(e) => setNeu({ ...neu, bedeutung: e.target.value })} /></div>
        </div>
        {neu.fach && regel(neu.fach) && <p className="klein" style={{ margin: '8px 0 0' }}>Bitte alle Formen mit eintragen: {regel(neu.fach)}</p>}
        <div className="zeile" style={{ marginTop: 10 }}><button>Hinzufügen</button></div>
      </form>
      <div className="karte">
        <h2>Alle Vokabeln <span className="chip">{liste.length}</span></h2>
        <div className="scroll"><table className="liste"><thead><tr><th>Fach</th><th>Wort</th><th>Bedeutung</th><th>Kasten</th><th></th></tr></thead><tbody>
          {liste.length === 0 ? <tr><td colSpan={5} className="klein">Noch keine Vokabeln. Füge welche hinzu oder übernimm sie aus den Heftfotos.</td></tr> :
            liste.map((v) => <tr key={v.id}><td>{v.fach}</td><td>{v.wort}</td><td>{v.bedeutung}</td><td>{v.kasten}</td><td><button className="x" onClick={() => loeschen(v.id)} aria-label="Löschen">✕</button></td></tr>)}
        </tbody></table></div>
      </div>
    </>
  );
}

function Techniken({ los }) {
  return (
    <>
      <div className="karte"><h2>Wie lerne ich am besten?</h2><p className="hinweis" style={{ margin: 0 }}>Gute Lerner haben einen Werkzeugkasten. Probier jede Technik mit Ace aus und finde heraus, welche zu dir passt.</p><p className="klein" style={{ margin: '6px 0 0' }}>Lern- und Gedächtnismethodik nach The Brain Academy.</p></div>
      <div className="technik">
        {TECHNIKEN.map((t) => (
          <div className="karte" key={t.id}>
            <h2 style={{ fontSize: 18 }}>{t.titel}</h2>
            <span className="chip gelb" style={{ alignSelf: 'flex-start' }}>{t.wofuer}</span>
            <p>{t.kurz}</p>
            {t.auftrag && <button className="rand" onClick={() => los(t.auftrag)}>Mit Ace ausprobieren</button>}
          </div>
        ))}
      </div>
    </>
  );
}
