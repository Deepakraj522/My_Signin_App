'use client';

import React from 'react';

interface ColorPickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

const SWATCHES = [
  '#ffffff', '#000000', '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#667eea',
  'rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)',
];

export function ColorPicker({ label, value, onChange }: ColorPickerProps) {
  return (
    <div className="style-input">
      <label>{label}</label>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#ffffff or rgba(...)"
        />
        <div className="color-swatches">
          {SWATCHES.map((swatch) => (
            <button
              key={swatch}
              className="color-swatch"
              style={{ background: swatch }}
              onClick={() => onChange(swatch)}
              title={swatch}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
