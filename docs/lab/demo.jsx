import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Drawer as D } from 'vaul';
const modes = ['Standard', 'Einrastpunkte', 'Scrollen', 'Tastatur'];
const hints = [
  'Zieh den Drawer langsam ein Drittel nach unten und lass ihn los.',
  'Zieh den Griff auf verschiedene Höhen oder tippe ihn mehrmals an.',
  'Scrolle durch die Liste. Zieh am Anfang der Liste weiter nach unten.',
  'Tippe auf dem Smartphone ins Eingabefeld und beobachte den oberen Rand.',
];
const stops = [0.43, 0.68, 0.93];
const repo = 'https://github.com/Jelllybean6/vaul';
function App() {
  const [m, set] = useState(
    Number(new URLSearchParams(location.search).get('m')) in modes
      ? Number(new URLSearchParams(location.search).get('m'))
      : 0,
  );
  const [open, toggle] = useState(false);
  const [snap, move] = useState(stops[0]);
  const [note, write] = useState('');
  return (
    <>
      <header>
        <a className="brand" href="./">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="9" fill="#18181b" />
            <path
              d="M6 23v-5q0-3 3-3h14q3 0 3 3v5M9 12q0-2 3-2h8q3 0 3 2M14 19h4"
              stroke="white"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          Vaul
        </a>
        <a href={repo} target="_blank" rel="noreferrer">
          GitHub ↗
        </a>
      </header>
      <main>
        <section>
          <h1>Drawer Playground</h1>
          <nav aria-label="Version">
            {[1, 2].map((n) => (
              <a key={n} aria-current={n === VER ? 'page' : undefined} href={'?v=' + n + '&m=' + m}>
                Vaul {n} {n === 2 ? '· Entwurf' : ''}
              </a>
            ))}
          </nav>
        </section>
        <div className="stage">
          <svg className="waves" viewBox="0 0 1000 440" preserveAspectRatio="none" aria-hidden="true">
            {Array.from({ length: 62 }, (_, i) => (
              <path
                key={i}
                d={
                  'M-20 ' +
                  (75 + i * 6) +
                  ' C220 ' +
                  (480 + i * 3) +
                  ' 300 ' +
                  (-300 + i * 11) +
                  ' 578 ' +
                  (148 + i * 5) +
                  ' S920 ' +
                  (170 + i * 6) +
                  ' 1040 ' +
                  (-35 + i * 7)
                }
                fill="none"
                stroke="#7665d4"
                strokeOpacity=".21"
              />
            ))}
          </svg>
          <div className="panels" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <D.Root
            key={m}
            open={open}
            onOpenChange={(o) => {
              toggle(o);
              if (o && m === 1) move(stops[0]);
            }}
            {...(m === 1 ? { snapPoints: stops, activeSnapPoint: snap, setActiveSnapPoint: move } : {})}
          >
            <D.Trigger className="launch">
              Drawer öffnen <span>↑</span>
            </D.Trigger>
            <D.Portal>
              <D.Overlay className="shade" />
              <D.Content className={'sheet mode' + m}>
                <div className="grip">
                  <D.Handle />
                </div>
                <div className="inner">
                  <div className="heading">
                    <D.Title>{modes[m]}</D.Title>
                    <D.Close aria-label="Schließen">×</D.Close>
                  </div>
                  <D.Description>{hints[m]}</D.Description>
                  {m === 0 && (
                    <p>
                      Bei welcher Bewegung schließt sich der Drawer? Probiere danach einen kurzen, schnellen Wisch und
                      vergleiche die andere Version.
                    </p>
                  )}
                  {m === 1 && (
                    <div className="levels">
                      {stops.map((s, i) => (
                        <button key={s} aria-pressed={s === snap} onClick={() => move(s)}>
                          {Math.round(s * 100)} %
                        </button>
                      ))}
                    </div>
                  )}
                  {m === 2 && (
                    <ol>
                      {Array.from({ length: 24 }, (_, i) => (
                        <li key={i}>{'Eintrag ' + String(i + 1).padStart(2, '0')}</li>
                      ))}
                    </ol>
                  )}
                  {m === 3 && (
                    <label>
                      Testnotiz
                      <input placeholder="Hier tippen …" value={note} onChange={(e) => write(e.target.value)} />
                      <small>Nur für diesen Test. Wird nicht gesendet.</small>
                    </label>
                  )}
                  <D.Close className="done">Fertig</D.Close>
                </div>
              </D.Content>
            </D.Portal>
          </D.Root>
        </div>
        <div className="choices">
          {modes.map((name, i) => (
            <button key={name} aria-pressed={i === m} onClick={() => set(i)}>
              {name}
            </button>
          ))}
        </div>
        <p className="hint">{hints[m]}</p>
        <footer>
          <a href={VER === 1 ? repo + '/tree/a29060e' : 'https://github.com/emilkowalski/vaul/pull/662'}>
            {VER === 1 ? 'Community-Fork · a29060e' : 'Emils PR #662 · 8a22e6f'} ↗
          </a>
          <a href="./notices.txt">Lizenzen</a>
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById('app')).render(<App />);
