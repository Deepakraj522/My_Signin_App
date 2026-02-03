'use client';

import React, { CSSProperties } from 'react';

// Generic block type for flexibility
interface GenericBlock {
  id: string;
  type: string;
  [key: string]: unknown;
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
          <h1 style={{ margin: 0, ...nameStyle }}>{String(block.name || '')}</h1>
          {block.tagline ? <p style={{ margin: '8px 0 0', ...taglineStyle }}>{String(block.tagline)}</p> : null}
        </div>
      );
    }

    case 'bio':
    case 'text': {
      const style = toStyles(block.style);
      return (
        <p style={{ margin: 0, ...style, ...selectableStyle }} onClick={handleClick}>
          {String(block.content || '')}
        </p>
      );
    }

    case 'tags': {
      const containerStyle = toStyles(block.containerStyle);
      const tagStyle = toStyles(block.tagStyle);
      const items = Array.isArray(block.items) ? block.items : [];

      return (
        <div style={{ ...containerStyle, ...selectableStyle }} onClick={handleClick}>
          {items.map((tag: unknown, index: number) => (
            <span key={index} style={tagStyle}>{String(tag)}</span>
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
          <h3 style={{ margin: 0, ...titleStyle }}>{String(block.title || '')}</h3>
          <p style={{ margin: '8px 0 0', ...contentStyle }}>{String(block.content || '')}</p>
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
          {block.title ? <h2 style={{ margin: '0 0 12px', ...titleStyle }}>{String(block.title)}</h2> : null}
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
              >
                {String(link.text || '')}
              </a>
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
              >
                {String(social.platform || '')}
              </a>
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
