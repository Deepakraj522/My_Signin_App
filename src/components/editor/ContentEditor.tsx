'use client';

import React from 'react';
import { ColorPicker } from './ColorPicker';

interface GenericBlock {
  id: string;
  type: string;
  [key: string]: unknown;
}

interface ContentEditorProps {
  block: GenericBlock;
  onUpdate: (updates: Record<string, unknown>) => void;
}

export function ContentEditor({ block, onUpdate }: ContentEditorProps) {
  switch (block.type) {
    case 'header':
      return (
        <div className="content-editor">
          <div className="style-input">
            <label>Name</label>
            <input
              type="text"
              value={String(block.name || '')}
              onChange={(e) => onUpdate({ name: e.target.value })}
              placeholder="Heading text — supports **bold**, *italic*"
            />
          </div>
          <InlineTextStyle
            styleKey="nameStyle"
            style={(block.nameStyle as Record<string, string>) || {}}
            onUpdate={onUpdate}
          />
          <div className="style-input">
            <label>Tagline</label>
            <input
              type="text"
              value={String(block.tagline || '')}
              onChange={(e) => onUpdate({ tagline: e.target.value })}
              placeholder="Subtitle text — supports **bold**, *italic*"
            />
          </div>
          <InlineTextStyle
            styleKey="taglineStyle"
            style={(block.taglineStyle as Record<string, string>) || {}}
            onUpdate={onUpdate}
          />
          <MarkdownHelp />
        </div>
      );

    case 'bio':
    case 'text':
      return (
        <div className="content-editor">
          <div className="style-input">
            <label>Content</label>
            <textarea
              value={String(block.content || '')}
              onChange={(e) => onUpdate({ content: e.target.value })}
              placeholder="Text content — supports **bold**, *italic*, [links](url)"
              rows={4}
            />
          </div>
          <InlineTextStyle
            styleKey="style"
            style={(block.style as Record<string, string>) || {}}
            onUpdate={onUpdate}
          />
          <MarkdownHelp />
        </div>
      );

    case 'card':
      return (
        <div className="content-editor">
          <div className="style-input">
            <label>Title</label>
            <input
              type="text"
              value={String(block.title || '')}
              onChange={(e) => onUpdate({ title: e.target.value })}
              placeholder="Card title — supports **bold**, *italic*"
            />
          </div>
          <InlineTextStyle
            styleKey="titleStyle"
            style={(block.titleStyle as Record<string, string>) || {}}
            onUpdate={onUpdate}
          />
          <div className="style-input">
            <label>Content</label>
            <textarea
              value={String(block.content || '')}
              onChange={(e) => onUpdate({ content: e.target.value })}
              placeholder="Card content — supports **bold**, *italic*, [links](url)"
              rows={3}
            />
          </div>
          <InlineTextStyle
            styleKey="contentStyle"
            style={(block.contentStyle as Record<string, string>) || {}}
            onUpdate={onUpdate}
          />
          <MarkdownHelp />
        </div>
      );

    case 'tags':
      return <TagsEditor items={(block.items as string[]) || []} onUpdate={onUpdate} />;

    case 'links':
      return <LinksEditor items={(block.items as Array<{ text: string; url?: string; style?: Record<string, unknown> }>) || []} onUpdate={onUpdate} />;

    case 'social':
      return <SocialEditor links={(block.links as Array<{ platform: string; url?: string; style?: Record<string, unknown> }>) || []} onUpdate={onUpdate} />;

    case 'spacer':
      return (
        <div className="content-editor">
          <div className="style-input">
            <label>Height</label>
            <input
              type="text"
              value={String(block.height || '20px')}
              onChange={(e) => onUpdate({ height: e.target.value })}
              placeholder="20px"
            />
          </div>
        </div>
      );

    case 'grid':
      return (
        <div className="content-editor">
          <div className="style-input">
            <label>Columns</label>
            <input
              type="number"
              value={Number(block.columns || 3)}
              min={1}
              max={6}
              onChange={(e) => {
                const cols = parseInt(e.target.value) || 3;
                onUpdate({
                  columns: cols,
                  containerStyle: {
                    ...(block.containerStyle as Record<string, unknown> || {}),
                    gridTemplateColumns: `repeat(${cols}, 1fr)`,
                  },
                });
              }}
            />
          </div>
        </div>
      );

    case 'section':
      return (
        <div className="content-editor">
          <div className="style-input">
            <label>Section Title</label>
            <input
              type="text"
              value={String(block.title || '')}
              onChange={(e) => onUpdate({ title: e.target.value })}
              placeholder="Section title — supports **bold**, *italic*"
            />
          </div>
          <MarkdownHelp />
        </div>
      );

    case 'divider':
      return (
        <div className="content-editor">
          <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>
            Divider block - edit styling below
          </p>
        </div>
      );

    default:
      return (
        <div className="content-editor">
          <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>
            No content fields for this block type
          </p>
        </div>
      );
  }
}

// Sub-component: Tags editor
function TagsEditor({ items, onUpdate }: { items: string[]; onUpdate: (updates: Record<string, unknown>) => void }) {
  const updateTag = (index: number, value: string) => {
    const newItems = [...items];
    newItems[index] = value;
    onUpdate({ items: newItems });
  };

  const addTag = () => {
    onUpdate({ items: [...items, 'New Tag'] });
  };

  const removeTag = (index: number) => {
    onUpdate({ items: items.filter((_, i) => i !== index) });
  };

  return (
    <div className="content-editor">
      <label style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginBottom: '6px', display: 'block' }}>Tags</label>
      <div className="tag-list-editor">
        {items.map((tag, index) => (
          <div key={index} className="tag-item-editor">
            <input
              type="text"
              value={tag}
              onChange={(e) => updateTag(index, e.target.value)}
            />
            <button className="remove-item-btn" onClick={() => removeTag(index)}>×</button>
          </div>
        ))}
        <button className="add-item-btn" onClick={addTag}>+ Add Tag</button>
      </div>
      <MarkdownHelp />
    </div>
  );
}

// Sub-component: Links editor with per-item style editing
function LinksEditor({
  items,
  onUpdate,
}: {
  items: Array<{ text: string; url?: string; style?: Record<string, unknown> }>;
  onUpdate: (updates: Record<string, unknown>) => void;
}) {
  const updateLink = (index: number, field: string, value: string) => {
    const newItems = items.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    );
    onUpdate({ items: newItems });
  };

  const updateLinkStyle = (index: number, prop: string, value: string) => {
    const newItems = items.map((item, i) =>
      i === index ? { ...item, style: { ...(item.style || {}), [prop]: value } } : item
    );
    onUpdate({ items: newItems });
  };

  const addLink = () => {
    onUpdate({
      items: [...items, {
        text: 'New Link',
        url: '#',
        style: { padding: '12px 24px', backgroundColor: 'rgba(255,255,255,0.1)', color: '#ffffff', borderRadius: '8px', fontSize: '14px' },
      }],
    });
  };

  const removeLink = (index: number) => {
    onUpdate({ items: items.filter((_, i) => i !== index) });
  };

  return (
    <div className="content-editor">
      <label style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginBottom: '6px', display: 'block' }}>Links</label>
      <div className="link-list-editor">
        {items.map((link, index) => (
          <div key={index} className="item-editor-block">
            <div className="link-item-editor">
              <input
                type="text"
                value={link.text}
                onChange={(e) => updateLink(index, 'text', e.target.value)}
                placeholder="Link text"
              />
              <input
                type="text"
                value={link.url || ''}
                onChange={(e) => updateLink(index, 'url', e.target.value)}
                placeholder="URL"
              />
              <button className="remove-item-btn" onClick={() => removeLink(index)}>×</button>
            </div>
            <ItemStyleEditor
              style={(link.style || {}) as Record<string, string>}
              onUpdate={(prop, value) => updateLinkStyle(index, prop, value)}
              label={link.text || `Link ${index + 1}`}
            />
          </div>
        ))}
        <button className="add-item-btn" onClick={addLink}>+ Add Link</button>
      </div>
      <MarkdownHelp />
    </div>
  );
}

// Sub-component: Social editor with per-item style editing
function SocialEditor({
  links,
  onUpdate,
}: {
  links: Array<{ platform: string; url?: string; style?: Record<string, unknown> }>;
  onUpdate: (updates: Record<string, unknown>) => void;
}) {
  const updateSocial = (index: number, field: string, value: string) => {
    const newLinks = links.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    );
    onUpdate({ links: newLinks });
  };

  const updateSocialStyle = (index: number, prop: string, value: string) => {
    const newLinks = links.map((item, i) =>
      i === index ? { ...item, style: { ...(item.style || {}), [prop]: value } } : item
    );
    onUpdate({ links: newLinks });
  };

  const addSocial = () => {
    onUpdate({
      links: [...links, {
        platform: 'Link',
        url: '#',
        style: { width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#ffffff', fontSize: '14px' },
      }],
    });
  };

  const removeSocial = (index: number) => {
    onUpdate({ links: links.filter((_, i) => i !== index) });
  };

  return (
    <div className="content-editor">
      <label style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginBottom: '6px', display: 'block' }}>Social Links</label>
      <div className="link-list-editor">
        {links.map((social, index) => (
          <div key={index} className="item-editor-block">
            <div className="link-item-editor">
              <input
                type="text"
                value={social.platform}
                onChange={(e) => updateSocial(index, 'platform', e.target.value)}
                placeholder="Platform"
              />
              <input
                type="text"
                value={social.url || ''}
                onChange={(e) => updateSocial(index, 'url', e.target.value)}
                placeholder="URL"
              />
              <button className="remove-item-btn" onClick={() => removeSocial(index)}>×</button>
            </div>
            <ItemStyleEditor
              style={(social.style || {}) as Record<string, string>}
              onUpdate={(prop, value) => updateSocialStyle(index, prop, value)}
              label={social.platform || `Social ${index + 1}`}
            />
          </div>
        ))}
        <button className="add-item-btn" onClick={addSocial}>+ Add Social</button>
      </div>
      <MarkdownHelp />
    </div>
  );
}

// Reusable per-item style editor (used by links, social, tags)
function ItemStyleEditor({
  style,
  onUpdate,
  label,
}: {
  style: Record<string, string>;
  onUpdate: (prop: string, value: string) => void;
  label: string;
}) {
  return (
    <details className="item-style-details">
      <summary className="item-style-summary">Style: {label}</summary>
      <div className="item-style-fields">
        <ColorPicker
          label="backgroundColor"
          value={style.backgroundColor || ''}
          onChange={(v) => onUpdate('backgroundColor', v)}
        />
        <ColorPicker
          label="color"
          value={style.color || ''}
          onChange={(v) => onUpdate('color', v)}
        />
        <div className="style-input">
          <label>padding</label>
          <input
            type="text"
            value={style.padding || ''}
            onChange={(e) => onUpdate('padding', e.target.value)}
            placeholder="12px 24px"
          />
        </div>
        <div className="style-input">
          <label>fontSize</label>
          <input
            type="text"
            value={style.fontSize || ''}
            onChange={(e) => onUpdate('fontSize', e.target.value)}
            placeholder="14px"
          />
        </div>
        <div className="style-input">
          <label>fontWeight</label>
          <input
            type="text"
            value={style.fontWeight || ''}
            onChange={(e) => onUpdate('fontWeight', e.target.value)}
            placeholder="600"
          />
        </div>
        <div className="style-input">
          <label>borderRadius</label>
          <input
            type="text"
            value={style.borderRadius || ''}
            onChange={(e) => onUpdate('borderRadius', e.target.value)}
            placeholder="8px"
          />
        </div>
        <div className="style-input">
          <label>border</label>
          <input
            type="text"
            value={style.border || ''}
            onChange={(e) => onUpdate('border', e.target.value)}
            placeholder="1px solid rgba(255,255,255,0.2)"
          />
        </div>
        <div className="style-input">
          <label>width</label>
          <input
            type="text"
            value={style.width || ''}
            onChange={(e) => onUpdate('width', e.target.value)}
            placeholder="auto"
          />
        </div>
        <div className="style-input">
          <label>height</label>
          <input
            type="text"
            value={style.height || ''}
            onChange={(e) => onUpdate('height', e.target.value)}
            placeholder="auto"
          />
        </div>
      </div>
    </details>
  );
}

/** Markdown formatting help shown under text inputs */
function MarkdownHelp() {
  return (
    <details className="md-help">
      <summary>Markdown formatting</summary>
      <ul className="md-help-list">
        <li><code>**Bold**</code></li>
        <li><code>*Italic*</code> or <code>_Italic_</code></li>
        <li><code>***Bold Italic***</code></li>
        <li><code>__Underline__</code></li>
        <li><code>[Link text](url)</code></li>
        <li><code>`Code`</code></li>
        <li><code>~~Strike~~</code></li>
        <li><code>==Highlight==</code></li>
        <li><code>~Subscript~</code></li>
        <li><code>^Superscript^</code></li>
        <li><code>[Text]&#123;red&#125;</code> or <code>[Text]&#123;#ff0&#125;</code></li>
        <li><code>Line\nBreak</code></li>
      </ul>
    </details>
  );
}

/** Inline color + fontSize controls shown directly under text inputs */
function InlineTextStyle({
  styleKey,
  style,
  onUpdate,
}: {
  styleKey: string;
  style: Record<string, string>;
  onUpdate: (updates: Record<string, unknown>) => void;
}) {
  const updateProp = (prop: string, value: string) => {
    onUpdate({ [styleKey]: { ...style, [prop]: value } });
  };

  const numSize = parseInt(style.fontSize) || '';

  return (
    <div className="inline-text-style">
      <ColorPicker
        label="color"
        value={style.color || ''}
        onChange={(v) => updateProp('color', v)}
      />
      <div className="style-input">
        <label>fontSize</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <input
            type="number"
            value={numSize}
            onChange={(e) => updateProp('fontSize', e.target.value ? `${e.target.value}px` : '')}
            placeholder="16"
            style={{ flex: 1 }}
          />
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)' }}>px</span>
        </div>
      </div>
      <div className="style-input">
        <label>fontWeight</label>
        <select value={style.fontWeight || ''} onChange={(e) => updateProp('fontWeight', e.target.value)}>
          <option value="">—</option>
          <option value="400">400</option>
          <option value="500">500</option>
          <option value="600">600</option>
          <option value="700">700</option>
          <option value="800">800</option>
        </select>
      </div>
    </div>
  );
}
