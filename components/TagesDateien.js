'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

/** Originale des Tages (Heftfotos, Material) als Vorschau zum Antippen. */
export default function TagesDateien({ kindId, tag, neu }) {
  const [liste, setListe] = useState([]);
  useEffect(() => {
    const q = new URLSearchParams(); if (kindId) q.set('kind', kindId); if (tag) q.set('tag', tag);
    api(`/api/lernen/dateien?${q}`).then((r) => setListe(r.dateien)).catch(() => {});
  }, [kindId, tag, neu]);
  if (!liste.length) return null;
  return (
    <div className="tagesdateien">
      <span className="klein">Deine Fotos und Unterlagen von heute:</span>
      <div className="vorschauen">{liste.map((d) => (
        <a key={d.id} href={`/api/dateien/${d.id}`} target="_blank" rel="noopener" className="vorschau" title={d.name}>
          {d.typ === 'application/pdf' ? <span className="pdfchip">PDF</span> : <img src={`/api/dateien/${d.id}`} alt={d.name || 'Foto'} loading="lazy" />}
        </a>))}</div>
    </div>
  );
}
