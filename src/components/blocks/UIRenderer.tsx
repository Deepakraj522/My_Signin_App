'use client';

import React, { CSSProperties } from 'react';
import { BlockRenderer } from './BlockRenderer';

interface GenericBlock {
  id: string;
  type: string;
  [key: string]: unknown;
}

interface PageConfig {
  title?: string;
  theme?: string;
  background?: string;
}

interface UIDocumentGeneric {
  page: PageConfig;
  blocks: GenericBlock[];
}

interface UIRendererProps {
  document: UIDocumentGeneric;
  onBlockClick?: (blockId: string) => void;
  onPageClick?: () => void;
  selectedBlockId?: string | null;
}

export function UIRenderer({
  document,
  onBlockClick,
  onPageClick,
  selectedBlockId,
}: UIRendererProps) {
  const { page, blocks } = document;

  const pageStyle: CSSProperties = {
    background: page.background || 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)',
    minHeight: '100%',
    width: '100%',
    padding: '24px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: page.theme === 'light' ? '#1a1a1a' : '#ffffff',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    boxSizing: 'border-box',
  };

  const handlePageClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && onPageClick) {
      onPageClick();
    }
  };

  return (
    <div style={pageStyle} onClick={handlePageClick}>
      {blocks.map((block) => (
        <BlockRenderer
          key={block.id}
          block={block}
          onBlockClick={onBlockClick}
          selectedBlockId={selectedBlockId}
        />
      ))}
    </div>
  );
}
