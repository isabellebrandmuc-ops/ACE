'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

const VORSCHLAEGE = {
  kind: ['Erklär mir das Thema von heute', 'Frag mich ab', 'Gib mir eine Übungsaufgabe', 'Was kommt in der nächsten Prüfung?', 'Such mir ein gutes Erklärvideo'],
};

/** Dauerhafter Chat mit Ace für ein Fach. kindId = Eltern lesen mit. */
export default function FachChat({ fach, kindId, eingebettet }) {
  const q = kindId ? `&kind=${kindId}` : '';
  const [chat, setChat] = useState(null);
  const [text, setText] = useState('');
  const [laeuft, setLaeuft] = useState(false);
  const [status, setStatus] = useState('');
  const box = useRef(null);
  useEffect(() => { setChat(null); api(`/api/fach/chat?fach=${encodeURIComponent(fach)}${q}`).then((r) => setChat(r.nachrichten)).catch((e) => setStatus(e.message)); }, [fach, kindId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [chat]);

  async function senden(eingabe) {
    const t = (eingabe ?? text).trim(); if (!t || laeuft) return;
    setText(''); setLaeuft(true); setStatus('');
    setChat((c) => [...(c || []), { role: 'user', content: t }, { role: 'assistant', content: '…' }]);
    try {
      const r = await fetch('/api/fach/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fach, text: t }) });
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).fehler || 'Ace ist gerade nicht erreichbar.');
      const leser = r.body.getReader(), dec = new TextDecoder(); let a = '';
      for (;;) { const { done, value } = await leser.read(); if (done) break; a += dec.decode(value, { stream: true }); setChat((c) => [...c.slice(0, -1), { role: 'assistant', content: a }]); }
    } catch (e) { setChat((c) => c.slice(0, -2)); setStatus(e.message); }
    setLaeuft(false);
  }
  const tag = (z) => (z ? new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }).format(new Date(z)) : '');

  return (
    <div className={eingebettet ? '' : 'karte'}>
      {!eingebettet && <h2>Ace für {fach}</h2>}
      <p className="hinweis">{kindId ? 'Hier siehst du alles, was dein Kind mit Ace in diesem Fach besprochen hat.' : `Dein ${fach}-Raum: Alles, was du hier mit Ace besprichst, bleibt gespeichert. Ace kennt deine Unterlagen, Noten und Prüfungen in ${fach} und kann im Internet nachschlagen.`}</p>
      <div className="chat fachchat" ref={box} aria-live="polite">
        {chat === null ? <p className="status">{status || 'Lädt …'}</p> : chat.length === 0 ? <p className="klein">Noch nichts besprochen.</p>
          : chat.map((m, i) => <div key={i} className={`nachricht ${m.role === 'user' ? 'kind-n' : 'ace-n'}`}>{m.content}{m.zeit && i % 2 === 0 ? <span className="zeitstempel">{tag(m.zeit)}</span> : null}</div>)}
      </div>
      {!kindId && (
        <>
          <div className="schnell" style={{ marginTop: 8 }}>{VORSCHLAEGE.kind.map((v) => <button key={v} className="gelb" disabled={laeuft} onClick={() => senden(v)}>{v}</button>)}</div>
          <form className="zeile" style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); senden(); }}>
            <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Frag Ace etwas zu ${fach} …`} aria-label="Nachricht" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); senden(); } }} />
            <button disabled={laeuft || !text.trim()}>Senden</button>
          </form>
        </>
      )}
      {status && <p className="status">{status}</p>}
    </div>
  );
}
