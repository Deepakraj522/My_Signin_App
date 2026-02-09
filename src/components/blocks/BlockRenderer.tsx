'use client';

import React, { CSSProperties } from 'react';
import { parseMarkdown } from '@/lib/markdown';

// Generic block type for flexibility
interface GenericBlock {
  id: string;
  type: string;
  [key: string]: unknown;
}

/** Render text with markdown formatting */
function MdText({ text, style, tag }: { text: string; style?: CSSProperties; tag?: 'h1' | 'h2' | 'h3' | 'p' | 'span' }) {
  const Tag = tag || 'span';
  return <Tag style={style} dangerouslySetInnerHTML={{ __html: parseMarkdown(text) }} />;
}

interface BlockRendererProps {
  block: GenericBlock;
  onBlockClick?: (blockId: string) => void;
  selectedBlockId?: string | null;
}

// Convert any style object to CSSProperties
function toStyles(style: unknown): CSSProperties {
  if (!style || typeof style !== 'object') return {};
  return style as CSSProperties;
}

export function BlockRenderer({
  block,
  onBlockClick,
  selectedBlockId,
}: BlockRendererProps): React.ReactElement | null {
  const isSelected = selectedBlockId === block.id;

  const selectableStyle: CSSProperties = onBlockClick
    ? {
        cursor: 'pointer',
        outline: isSelected ? '2px solid #667eea' : 'none',
        outlineOffset: '2px',
      }
    : {};

  const handleClick = (e: React.MouseEvent) => {
    if (onBlockClick) {
      e.stopPropagation();
      onBlockClick(block.id);
    }
  };

  switch (block.type) {
    case 'header': {
      const containerStyle = toStyles(block.containerStyle);
      const nameStyle = toStyles(block.nameStyle);
      const taglineStyle = toStyles(block.taglineStyle);

      return (
        <div style={{ ...containerStyle, ...selectableStyle }} onClick={handleClick}>
          <MdText text={String(block.name || '')} style={{ margin: 0, ...nameStyle }} tag="h1" />
          {block.tagline ? <MdText text={String(block.tagline)} style={{ margin: '8px 0 0', ...taglineStyle }} tag="p" /> : null}
        </div>
      );
    }

    case 'bio':
    case 'text': {
      const style = toStyles(block.style);
      return (
        <div style={{ margin: 0, ...style, ...selectableStyle }} onClick={handleClick}>
          <MdText text={String(block.content || '')} tag="p" style={{ margin: 0, lineHeight: 'inherit', fontSize: 'inherit', color: 'inherit' }} />
        </div>
      );
    }

    case 'tags': {
      const containerStyle = toStyles(block.containerStyle);
      const tagStyle = toStyles(block.tagStyle);
      const items = Array.isArray(block.items) ? block.items : [];

      return (
        <div style={{ ...containerStyle, ...selectableStyle }} onClick={handleClick}>
          {items.map((tag: unknown, index: number) => (
            <MdText key={index} text={String(tag)} style={tagStyle} tag="span" />
          ))}
        </div>
      );
    }

    case 'card': {
      const containerStyle = toStyles(block.containerStyle);
      const titleStyle = toStyles(block.titleStyle);
      const contentStyle = toStyles(block.contentStyle);

      return (
        <div style={{ ...containerStyle, ...selectableStyle }} onClick={handleClick}>
          <MdText text={String(block.title || '')} style={{ margin: 0, ...titleStyle }} tag="h3" />
          <MdText text={String(block.content || '')} style={{ margin: '8px 0 0', ...contentStyle }} tag="p" />
        </div>
      );
    }

    case 'grid': {
      const containerStyle = toStyles(block.containerStyle);
      const children = Array.isArray(block.children) ? block.children : [];

      return (
        <div style={{ ...containerStyle, ...selectableStyle }} onClick={handleClick}>
          {children.map((child: GenericBlock) => (
            <BlockRenderer
              key={child.id}
              block={child}
              onBlockClick={onBlockClick}
              selectedBlockId={selectedBlockId}
            />
          ))}
        </div>
      );
    }

    case 'section': {
      const containerStyle = toStyles(block.containerStyle);
      const titleStyle = toStyles(block.titleStyle);
      const children = Array.isArray(block.children) ? block.children : [];

      return (
        <section style={{ ...containerStyle, ...selectableStyle }} onClick={handleClick}>
          {block.title ? <MdText text={String(block.title)} style={{ margin: '0 0 12px', ...titleStyle }} tag="h2" /> : null}
          {children.map((child: GenericBlock) => (
            <BlockRenderer
              key={child.id}
              block={child}
              onBlockClick={onBlockClick}
              selectedBlockId={selectedBlockId}
            />
          ))}
        </section>
      );
    }

    case 'links': {
      const containerStyle = toStyles(block.containerStyle);
      const items = Array.isArray(block.items) ? block.items : [];

      return (
        <div style={{ ...containerStyle, ...selectableStyle }} onClick={handleClick}>
          {items.map((link: GenericBlock, index: number) => {
            const linkStyle = toStyles(link.style);
            return (
              <a
                key={index}
                href="#"
                style={{ textDecoration: 'none', display: 'inline-block', ...linkStyle }}
                onClick={(e) => e.preventDefault()}
                dangerouslySetInnerHTML={{ __html: parseMarkdown(String(link.text || '')) }}
              />
            );
          })}
        </div>
      );
    }

    case 'social': {
      const containerStyle = toStyles(block.containerStyle);
      const links = Array.isArray(block.links) ? block.links : [];

      return (
        <div style={{ ...containerStyle, ...selectableStyle }} onClick={handleClick}>
          {links.map((social: GenericBlock, index: number) => {
            const socialStyle = toStyles(social.style);
            return (
              <a
                key={index}
                href="#"
                style={{ textDecoration: 'none', ...socialStyle }}
                onClick={(e) => e.preventDefault()}
                dangerouslySetInnerHTML={{ __html: parseMarkdown(String(social.platform || '')) }}
              />
            );
          })}
        </div>
      );
    }

    case 'divider': {
      const style = toStyles(block.style);
      return (
        <hr
          style={{
            border: 'none',
            borderTop: '1px solid rgba(255,255,255,0.1)',
            margin: '12px 0',
            ...style,
            ...selectableStyle,
          }}
          onClick={handleClick}
        />
      );
    }

    case 'spacer': {
      return (
        <div
          style={{ height: String(block.height || '20px'), ...selectableStyle }}
          onClick={handleClick}
        />
      );
    }

    default:
      console.warn('Unknown block type:', block.type);
      return null;
  }
}
