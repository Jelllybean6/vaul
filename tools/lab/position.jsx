import React, { useLayoutEffect, useState } from 'react';
import { positionSample } from './position-metrics';
import { download, Monitor } from './diagnostics';
import './position.css';

export function PositionPage({ trace, settings, set, trigger }) {
  const [unit] = useState(() => window.innerHeight);
  const long = settings.lengthMode === 'Long';
  const height = Math.round(unit * (long ? 6 : 1.32));
  useLayoutEffect(() => {
    trace.log('Page length: ' + settings.lengthMode, positionSample());
  }, [settings.lengthMode, trace]);
  function jump(target) {
    const max = positionSample().maximumScroll;
    const top = target === 'Top' ? 0 : target === 'Middle' ? max / 2 : Math.max(0, max - 60);
    trace.log('Manual jump: ' + target);
    window.scrollTo(0, top);
  }
  return (
    <main className="position-page">
      <div className="ruler" aria-hidden="true" style={{ height }}>
        {Array.from({ length: Math.ceil(height / 100) }, (_, i) => (
          <span key={i}>{i * 100} px</span>
        ))}
      </div>
      <div className="position-panel">
        <div className="row">
          <h1>Native position</h1>
          <button className="export" onClick={() => download(trace, 'position', settings)}>
            Export report
          </button>
        </div>
        <p>Watch the ruler as the keyboard disappears. Check for a jump, even if Delta ends at 0 px.</p>
        <div className="position-options">
          <div role="group" aria-label="Keyboard strategy">
            {['Native', 'Restore', 'Body Lock'].map((strategy) => (
              <button
                key={strategy}
                aria-pressed={settings.strategy === strategy}
                onClick={() => set({ ...settings, strategy })}
              >
                {strategy}
              </button>
            ))}
          </div>
        </div>
        <div className="position-options">
          <div role="group" aria-label="Page length">
            {['Short', 'Long'].map((lengthMode) => (
              <button
                key={lengthMode}
                aria-pressed={settings.lengthMode === lengthMode}
                onClick={() => set({ ...settings, lengthMode })}
              >
                {lengthMode}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Starting position">
            {['Top', 'Middle', 'Near end'].map((label) => (
              <button key={label} onClick={() => jump(label)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <Monitor trace={trace} />
        <div className="row">
          <small>
            Vaul Lab · 500 ms
            <br />
            {__REV__} · <a href="./notices.txt">Licenses</a>
          </small>
          {trigger}
        </div>
      </div>
    </main>
  );
}
