'use client';

import React, { useState } from 'react';
import { ColorPicker } from './ColorPicker';

interface GenericBlock {
  id: string;
  type: string;
  [key: string]: unknown;
}

interface StyleEditorProps {
  block: GenericBlock;
  onUpdate: (updates: Record<string, unknown>) => void;
}

// Map of block types to their style keys
const STYLE_KEYS: Record<string, string[]> = {
  header: ['containerStyle', 'nameStyle', 'taglineStyle'],
  bio: ['style'],
  text: ['style'],
  card: ['containerStyle', 'titleStyle', 'contentStyle'],
  tags: ['containerStyle', 'tagStyle'],
  links: ['containerStyle'],
  social: ['containerStyle'],
  grid: ['containerStyle'],
  section: ['containerStyle', 'titleStyle'],
  divider: ['style'],
  spacer: [],
};

// CSS property groups
const TYPOGRAPHY_PROPS = ['fontSize', 'fontWeight', 'color', 'textAlign', 'lineHeight', 'letterSpacing'];
const SPACING_PROPS = ['padding', 'margin', 'gap'];
const BACKGROUND_PROPS = ['backgroundColor', 'background', 'backdropFilter'];
const BORDER_PROPS = ['border', 'borderRadius'];
const LAYOUT_PROPS = ['display', 'flexDirection', 'alignItems', 'justifyContent', 'flexWrap'];
const SIZE_PROPS = ['width', 'height', 'maxWidth', 'minHeight'];

// Dropdown options
const DROPDOWN_OPTIONS: Record<string, string[]> = {
  display: ['flex', 'grid', 'block', 'inline-flex'],
  flexDirection: ['row', 'column', 'row-reverse', 'column-reverse'],
  alignItems: ['center', 'flex-start', 'flex-end', 'stretch', 'baseline'],
  justifyContent: ['center', 'flex-start', 'flex-end', 'space-between', 'space-around', 'space-evenly'],
  textAlign: ['left', 'center', 'right', 'justify'],
  fontWeight: ['400', '500', '600', '700', '800', '900'],
  flexWrap: ['wrap', 'nowrap'],
};

// Properties that use number+px inputs
const PX_PROPS = ['fontSize', 'padding', 'margin', 'gap', 'borderRadius', 'width', 'height', 'maxWidth', 'minHeight', 'letterSpacing'];

export function StyleEditor({ block, onUpdate }: StyleEditorProps) {
  const styleKeys = STYLE_KEYS[block.type] || [];
  const [activeStyleKey, setActiveStyleKey] = useState(styleKeys[0] || '');

  if (styleKeys.length === 0) {
    return (
      <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)', padding: '8px 0' }}>
        No style properties for this block type
      </p>
    );
  }

  const currentStyle = (block[activeStyleKey] as Record<string, string>) || {};

  const updateStyleProp = (prop: string, value: string) => {
    onUpdate({
      [activeStyleKey]: { ...currentStyle, [prop]: value },
    });
  };

  return (
    <div className="style-editor">
      {/* Style key selector */}
      {styleKeys.length > 1 && (
        <div className="style-key-selector">
          {styleKeys.map((key) => (
            <button
              key={key}
              className={`style-key-tab ${activeStyleKey === key ? 'active' : ''}`}
              onClick={() => setActiveStyleKey(key)}
            >
              {key.replace('Style', '').replace('container', 'Container')}
            </button>
          ))}
        </div>
      )}

      {/* Typography */}
      <StyleSection title="Typography" props={TYPOGRAPHY_PROPS} style={currentStyle} onUpdate={updateStyleProp} />

      {/* Spacing */}
      <StyleSection title="Spacing" props={SPACING_PROPS} style={currentStyle} onUpdate={updateStyleProp} />

      {/* Background */}
      <BackgroundSection style={currentStyle} onUpdate={updateStyleProp} />

      {/* Border */}
      <StyleSection title="Border" props={BORDER_PROPS} style={currentStyle} onUpdate={updateStyleProp} />

      {/* Layout */}
      <StyleSection title="Layout" props={LAYOUT_PROPS} style={currentStyle} onUpdate={updateStyleProp} />

      {/* Size */}
      <StyleSection title="Size" props={SIZE_PROPS} style={currentStyle} onUpdate={updateStyleProp} />
    </div>
  );
}

// Collapsible section for a group of CSS properties
function StyleSection({
  title,
  props,
  style,
  onUpdate,
}: {
  title: string;
  props: string[];
  style: Record<string, string>;
  onUpdate: (prop: string, value: string) => void;
}) {
  // Only show props that have values or are commonly edited
  const relevantProps = props.filter((p) => style[p] !== undefined || isCommonProp(p));

  if (relevantProps.length === 0 && !props.some((p) => style[p] !== undefined)) {
    return null;
  }

  // Show all props in the group (some might be empty for user to fill in)
  const displayProps = props;

  return (
    <details className="style-section">
      <summary>{title}</summary>
      <div className="style-section-content">
        {displayProps.map((prop) => (
          <StyleInput
            key={prop}
            prop={prop}
            value={style[prop] || ''}
            onChange={(value) => onUpdate(prop, value)}
          />
        ))}
      </div>
    </details>
  );
}

// Block-level background gradient presets
const BG_PRESETS = [
  // Glass / transparent
  { name: 'Glass Light', value: 'rgba(255,255,255,0.05)' },
  { name: 'Glass Medium', value: 'rgba(255,255,255,0.08)' },
  { name: 'Glass Strong', value: 'rgba(255,255,255,0.12)' },
  { name: 'Dark Glass', value: 'rgba(0,0,0,0.3)' },
  { name: 'Dark Solid', value: 'rgba(0,0,0,0.5)' },
];

const BG_GRADIENT_PRESETS = [
  { name: 'Purple Glow', value: 'linear-gradient(135deg, rgba(102,78,234,0.15) 0%, rgba(118,75,162,0.08) 100%)' },
  { name: 'Blue Glow', value: 'linear-gradient(135deg, rgba(59,130,246,0.15) 0%, rgba(37,99,235,0.05) 100%)' },
  { name: 'Green Glow', value: 'linear-gradient(135deg, rgba(16,185,129,0.15) 0%, rgba(5,150,105,0.05) 100%)' },
  { name: 'Rose Glow', value: 'linear-gradient(135deg, rgba(244,63,94,0.12) 0%, rgba(190,18,60,0.05) 100%)' },
  { name: 'Amber Glow', value: 'linear-gradient(135deg, rgba(245,158,11,0.12) 0%, rgba(217,119,6,0.05) 100%)' },
  { name: 'Cyan Glow', value: 'linear-gradient(135deg, rgba(6,182,212,0.15) 0%, rgba(8,145,178,0.05) 100%)' },
  { name: 'Indigo', value: 'linear-gradient(135deg, rgba(79,70,229,0.2) 0%, rgba(55,48,163,0.05) 100%)' },
  { name: 'Sunset', value: 'linear-gradient(135deg, rgba(251,146,60,0.12) 0%, rgba(244,63,94,0.08) 100%)' },
];

const BACKDROP_PRESETS = [
  { name: 'None', value: '' },
  { name: 'Blur sm', value: 'blur(4px)' },
  { name: 'Blur md', value: 'blur(8px)' },
  { name: 'Blur lg', value: 'blur(12px)' },
  { name: 'Blur xl', value: 'blur(20px)' },
];

// Background section with color picker and presets
function BackgroundSection({
  style,
  onUpdate,
}: {
  style: Record<string, string>;
  onUpdate: (prop: string, value: string) => void;
}) {
  return (
    <details className="style-section">
      <summary>Background</summary>
      <div className="style-section-content">
        <ColorPicker
          label="backgroundColor"
          value={style.backgroundColor || ''}
          onChange={(v) => onUpdate('backgroundColor', v)}
        />

        {/* Solid/glass presets */}
        <div className="bg-preset-group">
          <label className="preset-label">Solid / Glass</label>
          <div className="color-swatches">
            {BG_PRESETS.map((p) => (
              <button
                key={p.name}
                className={`gradient-swatch ${style.backgroundColor === p.value ? 'active' : ''}`}
                style={{ background: p.value, border: style.backgroundColor === p.value ? '2px solid #667eea' : '1px solid rgba(255,255,255,0.2)' }}
                onClick={() => onUpdate('backgroundColor', p.value)}
                title={p.name}
              />
            ))}
          </div>
        </div>

        <div className="style-input">
          <label>background</label>
          <input
            type="text"
            value={style.background || ''}
            onChange={(e) => onUpdate('background', e.target.value)}
            placeholder="linear-gradient(...)"
          />
        </div>

        {/* Gradient presets */}
        <div className="bg-preset-group">
          <label className="preset-label">Gradients</label>
          <div className="color-swatches">
            {BG_GRADIENT_PRESETS.map((p) => (
              <button
                key={p.name}
                className={`gradient-swatch ${style.background === p.value ? 'active' : ''}`}
                style={{ background: p.value }}
                onClick={() => onUpdate('background', p.value)}
                title={p.name}
              />
            ))}
          </div>
        </div>

        {/* Backdrop filter */}
        <div className="style-input">
          <label>backdropFilter</label>
          <input
            type="text"
            value={style.backdropFilter || ''}
            onChange={(e) => onUpdate('backdropFilter', e.target.value)}
            placeholder="blur(10px)"
          />
        </div>
        <div className="bg-preset-group">
          <label className="preset-label">Blur presets</label>
          <div className="backdrop-presets">
            {BACKDROP_PRESETS.map((p) => (
              <button
                key={p.name}
                className={`backdrop-btn ${style.backdropFilter === p.value ? 'active' : ''}`}
                onClick={() => onUpdate('backdropFilter', p.value)}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        {/* Opacity */}
        <div className="style-input">
          <label>opacity</label>
          <input
            type="text"
            value={style.opacity || ''}
            onChange={(e) => onUpdate('opacity', e.target.value)}
            placeholder="1"
          />
        </div>
      </div>
    </details>
  );
}

// Individual style property input
function StyleInput({
  prop,
  value,
  onChange,
}: {
  prop: string;
  value: string;
  onChange: (value: string) => void;
}) {
  // Use dropdown for enum-like properties
  if (DROPDOWN_OPTIONS[prop]) {
    return (
      <div className="style-input">
        <label>{prop}</label>
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">—</option>
          {DROPDOWN_OPTIONS[prop].map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      </div>
    );
  }

  // Use number input for pixel-based properties
  if (PX_PROPS.includes(prop)) {
    const numValue = parseInt(value) || '';
    return (
      <div className="style-input">
        <label>{prop}</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <input
            type="number"
            value={numValue}
            onChange={(e) => {
              const v = e.target.value;
              onChange(v ? `${v}px` : '');
            }}
            placeholder="0"
            style={{ flex: 1 }}
          />
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)' }}>px</span>
        </div>
      </div>
    );
  }

  // Color property
  if (prop === 'color') {
    return (
      <ColorPicker label={prop} value={value} onChange={onChange} />
    );
  }

  // Default text input
  return (
    <div className="style-input">
      <label>{prop}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function isCommonProp(prop: string): boolean {
  return ['fontSize', 'color', 'padding', 'backgroundColor', 'borderRadius'].includes(prop);
}
