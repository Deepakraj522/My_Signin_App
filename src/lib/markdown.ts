/**
 * Inline Markdown parser for UI text content.
 * Converts markdown syntax to HTML string.
 * Only handles inline formatting (no block-level elements).
 */

export function parseMarkdown(text: string): string {
  if (!text) return '';

  let html = text;

  // Escape HTML entities first (prevent injection)
  html = html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Line breaks: \n → <br>
  html = html.replace(/\\n/g, '<br>');

  // Non-breaking space: \s
  html = html.replace(/\\s/g, '&nbsp;');

  // Code: `text` (must be before other formatters to protect code content)
  html = html.replace(/`([^`]+)`/g, '<code class="md-code">$1</code>');

  // Color with hex: [text]{#hex}
  html = html.replace(/\[([^\]]+)\]\{(#[a-fA-F0-9]{3,8})\}/g, '<span style="color:$2">$1</span>');

  // Color with name: [text]{colorname}
  html = html.replace(/\[([^\]]+)\]\{([a-zA-Z]+)\}/g, '<span style="color:$2">$1</span>');

  // Links: [text](url)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="md-link" target="_blank" rel="noopener">$1</a>');

  // Bold italic: ***text***
  html = html.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');

  // Bold: **text**
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Italic: *text*
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Underline: __text__
  html = html.replace(/__([^_]+)__/g, '<u>$1</u>');

  // Italic alt: _text_
  html = html.replace(/_([^_]+)_/g, '<em>$1</em>');

  // Strikethrough: ~~text~~
  html = html.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  // Highlight: ==text==
  html = html.replace(/==([^=]+)==/g, '<mark class="md-highlight">$1</mark>');

  // Superscript: ^text^
  html = html.replace(/\^([^^]+)\^/g, '<sup>$1</sup>');

  // Subscript: ~text~ (single tilde, after strikethrough which uses double)
  html = html.replace(/~([^~]+)~/g, '<sub>$1</sub>');

  return html;
}

/** Check if text contains any markdown syntax */
export function hasMarkdown(text: string): boolean {
  return /(\*{1,3}|__|~~|==|`|\^|~[^~]|\\n|\\s|\[[^\]]+\]\(|\[[^\]]+\]\{)/.test(text);
}
