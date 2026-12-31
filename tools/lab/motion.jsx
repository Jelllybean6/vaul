import React from 'react';
import { TRANSITIONS } from '../../src/constants';

const presets = {
  'Vaul classic': TRANSITIONS.EASE,
  'Sheet-like': [0.16, 0.9, 0.24, 1],
  'Soft settle': [0.22, 0.68, 0.28, 1.08],
  'Ease in-out': [0.42, 0, 0.58, 1],
  Linear: [0, 0, 1, 1],
};

export function CurveEditor({ curve, change }) {
  const selected = Object.keys(presets).find((name) => presets[name].every((v, i) => v === curve[i])) ?? 'Custom';
  const points = [0, 2].map((i) => [curve[i] * 200, 100 - curve[i + 1] * 100]);
  function drag(event) {
    const node = event.currentTarget;
    if (!node.hasPointerCapture(event.pointerId)) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(node.getScreenCTM().inverse());
    const next = [...curve];
    const i = Number(node.dataset.point);
    next[i] = Math.round(Math.max(0, Math.min(200, point.x)) / 2) / 100;
    next[i + 1] = Math.round(Math.max(-50, Math.min(150, 100 - point.y))) / 100;
    change(next);
  }
  return (
    <div className="curve-editor">
      <label className="select">
        Curve
        <select value={selected} onChange={(e) => change(presets[e.target.value])}>
          {Object.keys(presets).map((name) => (
            <option key={name}>{name}</option>
          ))}
          <option disabled>Custom</option>
        </select>
      </label>
      <svg viewBox="-12 -60 224 220" aria-hidden="true">
        <path d="M0 0H200V100H0Z M0 100L200 0" fill="none" stroke="var(--border)" />
        <path d={`M0 100 C${points[0]} ${points[1]} 200 0`} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
        {points.map(([x, y], i) => (
          <g key={i}>
            <line x1={i * 200} y1={100 - i * 100} x2={x} y2={y} stroke="var(--muted)" strokeDasharray="4 3" />
            <circle cx={x} cy={y} r="8" fill="var(--accent)" stroke="var(--bg)" strokeWidth="2" />
            <circle
              data-point={i * 2}
              cx={x}
              cy={y}
              r="15"
              fill="transparent"
              style={{ touchAction: 'none', cursor: 'grab' }}
              onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
              onPointerMove={drag}
            />
          </g>
        ))}
      </svg>
      <div className="coordinates">
        {['x1', 'y1', 'x2', 'y2'].map((key, i) => (
          <label key={key}>
            {key}
            <input
              type="number"
              step="0.01"
              min={i % 2 ? -0.5 : 0}
              max={i % 2 ? 1.5 : 1}
              key={curve[i]}
              defaultValue={curve[i]}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              onBlur={(e) => {
                const field = e.currentTarget;
                if (!Number.isFinite(field.valueAsNumber) || !field.validity.valid) {
                  field.value = String(curve[i]);
                  return;
                }
                const next = [...curve];
                next[i] = field.valueAsNumber;
                change(next);
              }}
            />
          </label>
        ))}
      </div>
      <small>Drag the points or edit the coordinates. Sheet-like is a fixed curve, not a physics simulation.</small>
    </div>
  );
}
