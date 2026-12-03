import Link from 'next/link';
import AceFigur from '@/components/AceFigur';

export default function Start() {
  return (
    <>
      <header className="kopf" style={{ paddingBottom: 14 }}><div className="kopf-in"><span className="marke">Ace<span className="ml" aria-hidden="true"></span></span></div></header>
      <main className="haupt">
        <section className="start">
          <div>
            <h1>Jeden Tag ein bisschen Schule. Mit Ace.</h1>
            <p>Ace ist ein KI-Lerncoach fürs Handy. Eltern hinterlegen Stundenplan, Bücher und Lücken. Ace geht dann jeden Tag mit dem Kind den Stoff durch, übt, fragt Vokabeln ab und bereitet den nächsten Schultag vor.</p>
            <div className="zeile" style={{ marginTop: 20 }}>
              <Link href="/kind"><button className="gelb">Ich lerne mit Ace</button></Link>
              <Link href="/eltern"><button className="rand">Ich bin Elternteil</button></Link>
            </div>
          </div>
          <AceFigur />
        </section>
        <div className="raster">
          <div className="karte"><h2><span className="nr">1</span>Heft fotografieren</h2><p className="hinweis">Ace liest die Hefteinträge und das Hausaufgabenheft und erkennt, was heute dran war.</p></div>
          <div className="karte"><h2><span className="nr">2</span>Mit Ace lernen</h2><p className="hinweis">Erklären, nachfragen, üben. Ace sagt keine Lösungen vor, sondern bringt das Kind selbst drauf.</p></div>
          <div className="karte"><h2><span className="nr">3</span>Fit für morgen</h2><p className="hinweis">Vokabeln im Karteikasten, Hausaufgaben-Check und ein kurzer Bericht für die Eltern.</p></div>
        </div>
      </main>
      <footer className="fuss"><Link href="/datenschutz">Datenschutz</Link> · <Link href="/impressum">Impressum</Link></footer>
    </>
  );
}
