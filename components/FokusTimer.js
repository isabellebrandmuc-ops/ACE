'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

function piep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((t) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.15); });
  } catch {}
  try { navigator.vibrate?.([200, 100, 200]); } catch {}
}

/** Pomodoro-Timer. Fokuszeit kommt aus dem Profil (Alter × 2 oder Eltern-Einstellung). Fertige Runden werden gespeichert. */
export default function FokusTimer({ minuten = 25, runden: start = 0, onRunde }) {
  const [modus, setModus] = useState(null); // {art, ende}
  const [rest, setRest] = useState(0);
  const [runden, setRunden] = useState(start);
  const tick = useRef(null);
  const pause = minuten >= 25 ? 5 : 3;

  useEffect(() => {
    if (!modus) return;
    const f = () => {
      const r = Math.max(0, Math.round((modus.ende - Date.now()) / 1000));
      setRest(r);
      if (r === 0) {
        piep();
        if (modus.art === 'fokus') {
          setRunden((n) => n + 1);
          api('/api/lernen/fokus', {}).then((x) => { setRunden(x.fokusrunden); onRunde?.(x.fokusrunden); }).catch(() => {});
          setModus({ art: 'pause', ende: Date.now() + pause * 60000 });
        } else if (modus.art === 'start') setModus({ art: 'frage', ende: Date.now() });
        else setModus(null);
      }
    };
    if (modus.art === 'frage') return;
    f(); tick.current = setInterval(f, 1000);
    return () => clearInterval(tick.current);
  }, [modus]); // eslint-disable-line react-hooks/exhaustive-deps

  const starte = (art, min) => setModus({ art, ende: Date.now() + min * 60000 });
  const mm = String(Math.floor(rest / 60)).padStart(2, '0'), ss = String(rest % 60).padStart(2, '0');
  const titel = { fokus: `Fokuszeit (${minuten} Min.)`, start: '5-Minuten-Start', pause: 'Pause: steh auf, beweg dich, trink was', frage: '5 Minuten geschafft! Weitermachen?' };
  return (
    <div className="karte timer" id="timer-karte">
      <div className="zeile" style={{ justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ marginBottom: 0 }}>Fokus-Timer</h2>
          <p className="hinweis" style={{ margin: 0 }}>{modus ? titel[modus.art] : runden ? `Heute ${runden} Fokusrunde${runden > 1 ? 'n' : ''} geschafft` : `Handy weg, Wasser hin. Deine Fokuszeit: ${minuten} Minuten.`}</p>
        </div>
        {modus && modus.art !== 'frage' && <div className="uhr" aria-live="polite">{mm}:{ss}</div>}
      </div>
      {runden > 0 && <div className="runden" aria-label={`${runden} Runden`}>{Array.from({ length: Math.min(runden, 12) }, (_, i) => <span key={i} />)}</div>}
      <div className="zeile" style={{ marginTop: 10 }}>
        {!modus ? (<><button onClick={() => starte('fokus', minuten)}>{minuten} Minuten Fokus</button><button className="rand" onClick={() => starte('start', 5)}>Nur 5 Minuten</button></>)
          : modus.art === 'frage' ? (<><button onClick={() => starte('fokus', minuten)}>Ja, {minuten} Minuten Fokus</button><button className="rand" onClick={() => setModus(null)}>Erstmal nicht</button></>)
          : (<button className="rand" onClick={() => setModus(null)}>Stopp</button>)}
      </div>
    </div>
  );
}
