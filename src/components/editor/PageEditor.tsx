'use client';

import React from 'react';
import { ColorPicker } from './ColorPicker';

interface PageConfig {
  title?: string;
  theme?: string;
  background?: string;
}

interface PageEditorProps {
  page: PageConfig;
  onUpdate: (updates: Partial<PageConfig>) => void;
}

const GRADIENT_PRESETS = [
  // Dark themes
  { name: 'Cyber', value: 'linear-gradient(135deg, #0c0c1d 0%, #1a1a3e 50%, #0c0c1d 100%)' },
  { name: 'Purple', value: 'linear-gradient(135deg, #1a1a2e 0%, #2d1b4e 50%, #1a1a2e 100%)' },
  { name: 'Blue', value: 'linear-gradient(180deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)' },
  { name: 'Warm', value: 'linear-gradient(135deg, #1c1917 0%, #292524 50%, #1c1917 100%)' },
  { name: 'Green', value: 'linear-gradient(135deg, #0a1f1a 0%, #1a3d2e 50%, #0a1f1a 100%)' },
  { name: 'Sunset', value: 'linear-gradient(135deg, #1a0a2e 0%, #3d1a1a 50%, #1a0a2e 100%)' },
  // Vivid
  { name: 'Ocean', value: 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)' },
  { name: 'Midnight', value: 'linear-gradient(135deg, #020024 0%, #090979 50%, #00d4ff 100%)' },
  { name: 'Rose', value: 'linear-gradient(135deg, #2b1029 0%, #4a1942 50%, #2b1029 100%)' },
  { name: 'Aurora', value: 'linear-gradient(135deg, #0a0e27 0%, #1a3a4a 40%, #0d2b3e 70%, #0a0e27 100%)' },
  { name: 'Ember', value: 'linear-gradient(135deg, #1f0f0f 0%, #3d1c1c 50%, #1f0f0f 100%)' },
  { name: 'Slate', value: 'linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #334155 100%)' },
  // Gradients with accent
  { name: 'Neon', value: 'linear-gradient(135deg, #0a0a0a 0%, #1a0a2e 40%, #0a2a1a 100%)' },
  { name: 'Indigo', value: 'linear-gradient(135deg, #0f0720 0%, #1e1050 50%, #0f0720 100%)' },
  { name: 'Teal', value: 'linear-gradient(135deg, #0a1a1a 0%, #0d3b3b 50%, #0a1a1a 100%)' },
  { name: 'Charcoal', value: 'linear-gradient(180deg, #111111 0%, #1a1a1a 50%, #111111 100%)' },
];

export function PageEditor({ page, onUpdate }: PageEditorProps) {
  return (
    <div className="page-editor">
      <div className="style-input">
        <label>Page Title</label>
        <input
          type="text"
          value={page.title || ''}
          onChange={(e) => onUpdate({ title: e.target.value })}
          placeholder="Page title"
        />
      </div>

      <div className="style-input">
        <label>Background</label>
        <input
          type="text"
          value={page.background || ''}
          onChange={(e) => onUpdate({ background: e.target.value })}
          placeholder="linear-gradient(...)"
        />
      </div>

      <div className="gradient-presets">
        <label style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginBottom: '6px', display: 'block' }}>
          Preset Gradients
        </label>
        <div className="color-swatches">
          {GRADIENT_PRESETS.map((preset) => (
            <button
              key={preset.name}
              className="gradient-swatch"
              style={{ background: preset.value }}
              onClick={() => onUpdate({ background: preset.value })}
              title={preset.name}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
