'use client';
import { useEffect, useRef, useState } from 'react';

function piep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((t) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.15); });
  } catch {}
  try { navigator.vibrate?.([200, 100, 200]); } catch {}
}

export default function FokusTimer() {
  const [modus, setModus] = useState(null); // {art, ende}
  const [rest, setRest] = useState(0);
  const [runden, setRunden] = useState(0);
  const tick = useRef(null);

  useEffect(() => {
    if (!modus) return;
    const f = () => {
      const r = Math.max(0, Math.round((modus.ende - Date.now()) / 1000));
      setRest(r);
      if (r === 0) {
        piep();
        if (modus.art === 'fokus' || modus.art === 'start') { setRunden((n) => n + 1); setModus({ art: 'pause', ende: Date.now() + 5 * 60000 }); }
        else setModus(null);
      }
    };
    f(); tick.current = setInterval(f, 1000);
    return () => clearInterval(tick.current);
  }, [modus]);

  const starte = (art, min) => setModus({ art, ende: Date.now() + min * 60000 });
  const mm = String(Math.floor(rest / 60)).padStart(2, '0'), ss = String(rest % 60).padStart(2, '0');
  const titel = { fokus: 'Fokuszeit', start: '5-Minuten-Start', pause: 'Pause: steh auf, beweg dich, trink was' };
  return (
    <div className="karte timer">
      <div className="zeile" style={{ justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ marginBottom: 0 }}>Fokus-Timer</h2>
          <p className="hinweis" style={{ margin: 0 }}>{modus ? titel[modus.art] : runden ? `${runden} Fokusrunde${runden > 1 ? 'n' : ''} geschafft` : 'Handy weg, Wasser hin, los geht’s.'}</p>
        </div>
        {modus && <div className="uhr" aria-live="polite">{mm}:{ss}</div>}
      </div>
      <div className="zeile" style={{ marginTop: 10 }}>
        {!modus ? (<><button onClick={() => starte('fokus', 25)}>25 Minuten Fokus</button><button className="rand" onClick={() => starte('start', 5)}>Nur 5 Minuten</button></>)
          : (<>{modus.art === 'start' && <button onClick={() => starte('fokus', 20)}>Läuft gut, 20 Minuten weiter</button>}<button className="rand" onClick={() => setModus(null)}>Stopp</button></>)}
      </div>
    </div>
  );
}
