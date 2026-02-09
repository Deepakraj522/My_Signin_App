/**
 * Export UI Document as a standalone HTML file.
 * Renders all blocks as clean HTML with inline styles, centered on the page.
 */

import { parseMarkdown } from './markdown';

interface Block {
  id: string;
  type: string;
  [key: string]: unknown;
}

interface UIDoc {
  page: { title?: string; theme?: string; background?: string };
  blocks: Block[];
}

function styleToString(style: unknown): string {
  if (!style || typeof style !== 'object') return '';
  const s = style as Record<string, string>;
  return Object.entries(s)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k.replace(/([A-Z])/g, '-$1').toLowerCase()}:${v}`)
    .join(';');
}

function md(text: string): string {
  return parseMarkdown(text || '');
}

function renderBlock(block: Block): string {
  switch (block.type) {
    case 'header': {
      const cs = styleToString(block.containerStyle);
      const ns = styleToString(block.nameStyle);
      const ts = styleToString(block.taglineStyle);
      return `<div style="${cs}">
        <h1 style="margin:0;${ns}">${md(String(block.name || ''))}</h1>
        ${block.tagline ? `<p style="margin:8px 0 0;${ts}">${md(String(block.tagline))}</p>` : ''}
      </div>`;
    }
    case 'bio':
    case 'text': {
      const s = styleToString(block.style);
      return `<p style="margin:0;${s}">${md(String(block.content || ''))}</p>`;
    }
    case 'card': {
      const cs = styleToString(block.containerStyle);
      const ts = styleToString(block.titleStyle);
      const cns = styleToString(block.contentStyle);
      return `<div style="${cs}">
        <h3 style="margin:0;${ts}">${md(String(block.title || ''))}</h3>
        <p style="margin:8px 0 0;${cns}">${md(String(block.content || ''))}</p>
      </div>`;
    }
    case 'tags': {
      const cs = styleToString(block.containerStyle);
      const ts = styleToString(block.tagStyle);
      const items = Array.isArray(block.items) ? block.items : [];
      return `<div style="${cs}">
        ${items.map((t: string) => `<span style="${ts}">${md(String(t))}</span>`).join('')}
      </div>`;
    }
    case 'grid': {
      const cs = styleToString(block.containerStyle);
      const children = Array.isArray(block.children) ? block.children : [];
      return `<div style="${cs}">
        ${children.map((c: Block) => renderBlock(c)).join('')}
      </div>`;
    }
    case 'section': {
      const cs = styleToString(block.containerStyle);
      const ts = styleToString(block.titleStyle);
      const children = Array.isArray(block.children) ? block.children : [];
      return `<section style="${cs}">
        ${block.title ? `<h2 style="margin:0 0 12px;${ts}">${md(String(block.title))}</h2>` : ''}
        ${children.map((c: Block) => renderBlock(c)).join('')}
      </section>`;
    }
    case 'links': {
      const cs = styleToString(block.containerStyle);
      const items = Array.isArray(block.items) ? block.items : [];
      return `<div style="${cs}">
        ${items.map((link: { text?: string; url?: string; style?: unknown }) =>
          `<a href="${link.url || '#'}" style="text-decoration:none;display:inline-block;${styleToString(link.style)}">${md(String(link.text || ''))}</a>`
        ).join('')}
      </div>`;
    }
    case 'social': {
      const cs = styleToString(block.containerStyle);
      const links = Array.isArray(block.links) ? block.links : [];
      return `<div style="${cs}">
        ${links.map((s: { platform?: string; url?: string; style?: unknown }) =>
          `<a href="${s.url || '#'}" style="text-decoration:none;${styleToString(s.style)}">${md(String(s.platform || ''))}</a>`
        ).join('')}
      </div>`;
    }
    case 'divider': {
      const s = styleToString(block.style);
      return `<hr style="border:none;border-top:1px solid rgba(255,255,255,0.1);margin:12px 0;${s}" />`;
    }
    case 'spacer':
      return `<div style="height:${String(block.height || '20px')}"></div>`;
    default:
      return '';
  }
}

export function generateHTML(doc: UIDoc): string {
  const bg = doc.page.background || 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)';
  const color = doc.page.theme === 'light' ? '#1a1a1a' : '#ffffff';
  const title = doc.page.title || 'Untitled';

  const blocksHtml = doc.blocks.map(renderBlock).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: ${bg};
      color: ${color};
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      min-height: 100vh;
      display: flex;
      justify-content: center;
    }
    .page-wrapper {
      width: 100%;
      max-width: 960px;
      padding: 32px 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    code { background: rgba(255,255,255,0.1); padding: 1px 6px; border-radius: 4px; font-family: monospace; font-size: 0.9em; }
    mark { background: rgba(250,204,21,0.25); color: inherit; padding: 0 4px; border-radius: 2px; }
    a { color: #667eea; }
  </style>
</head>
<body>
  <div class="page-wrapper">
    ${blocksHtml}
  </div>
</body>
</html>`;
}
