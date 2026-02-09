'use client';

import React, { useState } from 'react';
import { ContentEditor } from './ContentEditor';
import { StyleEditor } from './StyleEditor';
import { PageEditor } from './PageEditor';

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

type SelectedTarget = { type: 'block'; id: string } | { type: 'page' } | null;

/** Recursively find a block by id (searches children of grid/section) */
function findBlockRecursive(blocks: GenericBlock[], id: string): GenericBlock | null {
  for (const block of blocks) {
    if (block.id === id) return block;
    if (Array.isArray(block.children)) {
      const found = findBlockRecursive(block.children as GenericBlock[], id);
      if (found) return found;
    }
  }
  return null;
}

/** Find the parent array and index for a block */
function findBlockContext(blocks: GenericBlock[], id: string): { siblings: GenericBlock[]; index: number } | null {
  const idx = blocks.findIndex((b) => b.id === id);
  if (idx !== -1) return { siblings: blocks, index: idx };
  for (const block of blocks) {
    if (Array.isArray(block.children)) {
      const found = findBlockContext(block.children as GenericBlock[], id);
      if (found) return found;
    }
  }
  return null;
}

/** Find the parent block of a given block id */
function findParentBlock(blocks: GenericBlock[], id: string): GenericBlock | null {
  for (const block of blocks) {
    if (Array.isArray(block.children)) {
      const children = block.children as GenericBlock[];
      if (children.some((c) => c.id === id)) return block;
      const found = findParentBlock(children, id);
      if (found) return found;
    }
  }
  return null;
}

interface EditPanelProps {
  selectedTarget: SelectedTarget;
  blocks: GenericBlock[];
  page: PageConfig;
  hasUnsavedChanges: boolean;
  onUpdateBlock: (blockId: string, updates: Record<string, unknown>) => void;
  onUpdatePage: (updates: Partial<PageConfig>) => void;
  onAddBlock: (type: string, afterBlockId?: string) => void;
  onRemoveBlock: (blockId: string) => void;
  onMoveBlock: (blockId: string, direction: 'up' | 'down') => void;
  onSave: () => void;
  onBack: () => void;
  onUndo: () => void;
  onRedo: () => void;
  isSaving: boolean;
}

const ALL_BLOCK_TYPES = [
  { value: 'header', label: 'Header' },
  { value: 'bio', label: 'Bio/Text' },
  { value: 'card', label: 'Card' },
  { value: 'tags', label: 'Tags' },
  { value: 'links', label: 'Links' },
  { value: 'social', label: 'Social' },
  { value: 'grid', label: 'Grid' },
  { value: 'divider', label: 'Divider' },
  { value: 'spacer', label: 'Spacer' },
];

// Grid children can ONLY be cards
const GRID_CHILD_TYPES = [
  { value: 'card', label: 'Card' },
];

// Section children - content blocks only, no containers
const SECTION_CHILD_TYPES = [
  { value: 'bio', label: 'Bio/Text' },
  { value: 'card', label: 'Card' },
  { value: 'tags', label: 'Tags' },
  { value: 'links', label: 'Links' },
  { value: 'divider', label: 'Divider' },
  { value: 'spacer', label: 'Spacer' },
];

/** Get allowed block types based on context */
function getAllowedBlockTypes(selectedBlock: GenericBlock, blocks: GenericBlock[]) {
  // Selected block IS a grid → add card inside it
  if (selectedBlock.type === 'grid') return GRID_CHILD_TYPES;

  // Selected block IS a section → add content blocks inside it
  if (selectedBlock.type === 'section') return SECTION_CHILD_TYPES;

  // Check if selected block is inside a container
  const parent = findParentBlock(blocks, selectedBlock.id);
  if (parent?.type === 'grid') return GRID_CHILD_TYPES;
  if (parent?.type === 'section') return SECTION_CHILD_TYPES;

  // Top-level → all types
  return ALL_BLOCK_TYPES;
}

export function EditPanel({
  selectedTarget,
  blocks,
  page,
  hasUnsavedChanges,
  onUpdateBlock,
  onUpdatePage,
  onAddBlock,
  onRemoveBlock,
  onMoveBlock,
  onSave,
  onBack,
  onUndo,
  onRedo,
  isSaving,
}: EditPanelProps) {
  const [showAddMenu, setShowAddMenu] = useState(false);

  const selectedBlock = selectedTarget?.type === 'block'
    ? findBlockRecursive(blocks, selectedTarget.id)
    : null;

  const blockContext = selectedTarget?.type === 'block'
    ? findBlockContext(blocks, selectedTarget.id)
    : null;

  const isPageSelected = selectedTarget?.type === 'page';

  return (
    <div className="edit-panel">
      {/* Header */}
      <div className="edit-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button className="back-to-chat-btn" onClick={onBack}>
            &larr; Chat
          </button>
          {selectedBlock && (
            <span className="block-type-badge">{selectedBlock.type}</span>
          )}
          {isPageSelected && (
            <span className="block-type-badge">page</span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button className="undo-redo-btn" onClick={onUndo} title="Undo (Ctrl+Z)">&#x21B6;</button>
          <button className="undo-redo-btn" onClick={onRedo} title="Redo (Ctrl+Shift+Z)">&#x21B7;</button>
        </div>
      </div>

      {/* Structure toolbar (only for block selection) */}
      {selectedBlock && (
        <div className="edit-panel-toolbar">
          <button
            className="toolbar-btn"
            onClick={() => onMoveBlock(selectedBlock.id, 'up')}
            disabled={!blockContext || blockContext.index <= 0}
            title="Move Up"
          >
            ↑
          </button>
          <button
            className="toolbar-btn"
            onClick={() => onMoveBlock(selectedBlock.id, 'down')}
            disabled={!blockContext || blockContext.index >= blockContext.siblings.length - 1}
            title="Move Down"
          >
            ↓
          </button>
          <button
            className="toolbar-btn delete"
            onClick={() => onRemoveBlock(selectedBlock.id)}
            title="Delete Block"
          >
            Delete
          </button>
          <div style={{ position: 'relative' }}>
            <button
              className="toolbar-btn add"
              onClick={() => setShowAddMenu(!showAddMenu)}
              title="Add Block"
            >
              + Add
            </button>
            {showAddMenu && (
              <div className="add-block-menu">
                {getAllowedBlockTypes(selectedBlock, blocks).map((bt) => (
                  <button
                    key={bt.value}
                    className="add-block-option"
                    onClick={() => {
                      onAddBlock(bt.value, selectedBlock.id);
                      setShowAddMenu(false);
                    }}
                  >
                    {bt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Content area */}
      <div className="edit-panel-content">
        {isPageSelected && (
          <PageEditor page={page} onUpdate={onUpdatePage} />
        )}

        {selectedBlock && (
          <>
            <details className="style-section" open>
              <summary>Content</summary>
              <div className="style-section-content">
                <ContentEditor
                  block={selectedBlock}
                  onUpdate={(updates) => onUpdateBlock(selectedBlock.id, updates)}
                />
              </div>
            </details>

            <StyleEditor
              block={selectedBlock}
              onUpdate={(updates) => onUpdateBlock(selectedBlock.id, updates)}
            />
          </>
        )}

        {!selectedBlock && !isPageSelected && (
          <div style={{ padding: '20px', textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '13px' }}>
            Click a block in the preview to edit it, or click the background to edit page settings.
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="edit-panel-footer">
        {hasUnsavedChanges && (
          <span className="unsaved-indicator">Unsaved changes</span>
        )}
        <button
          className="save-changes-btn"
          onClick={onSave}
          disabled={!hasUnsavedChanges || isSaving}
        >
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}
