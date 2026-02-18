'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { UIRenderer } from '@/components/blocks/UIRenderer';
import { EditPanel } from '@/components/editor/EditPanel';
import { generateHTML } from '@/lib/exportHtml';
import html2canvas from 'html2canvas';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
}

interface Chat {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
}

interface UIDocumentType {
  page: { title?: string; theme?: string; background?: string };
  blocks: Array<{ id: string; type: string; [key: string]: unknown }>;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type Block = { id: string; type: string; children?: Block[]; [key: string]: unknown };

/** Walk blocks (and their children) to find a block by id */
function findBlockRecursive(blocks: Block[], id: string): Block | null {
  for (const block of blocks) {
    if (block.id === id) return block;
    if (Array.isArray(block.children)) {
      const found = findBlockRecursive(block.children as Block[], id);
      if (found) return found;
    }
  }
  return null;
}

/** Immutable recursive update: returns new blocks array with the matching block merged */
function updateBlockInTree(blocks: Block[], id: string, updates: Record<string, unknown>): Block[] {
  return blocks.map((block) => {
    if (block.id === id) return { ...block, ...updates };
    if (Array.isArray(block.children)) {
      const updatedChildren = updateBlockInTree(block.children as Block[], id, updates);
      if (updatedChildren !== block.children) return { ...block, children: updatedChildren };
    }
    return block;
  });
}

/** Immutable recursive remove: returns new blocks array without the matching block */
function removeBlockFromTree(blocks: Block[], id: string): Block[] {
  const result: Block[] = [];
  for (const block of blocks) {
    if (block.id === id) continue; // skip this block
    if (Array.isArray(block.children)) {
      const filteredChildren = removeBlockFromTree(block.children as Block[], id);
      if (filteredChildren !== block.children) {
        result.push({ ...block, children: filteredChildren });
        continue;
      }
    }
    result.push(block);
  }
  // Return same reference if nothing changed (for React bailout)
  if (result.length === blocks.length && result.every((b, i) => b === blocks[i])) return blocks;
  return result;
}

/** Immutable recursive move: swap block with sibling in its parent array */
function moveBlockInTree(blocks: Block[], id: string, direction: 'up' | 'down'): Block[] {
  // Try top-level first
  const idx = blocks.findIndex((b) => b.id === id);
  if (idx !== -1) {
    const newIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= blocks.length) return blocks;
    const newBlocks = [...blocks];
    [newBlocks[idx], newBlocks[newIdx]] = [newBlocks[newIdx], newBlocks[idx]];
    return newBlocks;
  }
  // Recurse into children
  return blocks.map((block) => {
    if (!Array.isArray(block.children)) return block;
    const movedChildren = moveBlockInTree(block.children as Block[], id, direction);
    if (movedChildren !== block.children) return { ...block, children: movedChildren };
    return block;
  });
}

/** Insert a block after afterBlockId, searching recursively into children */
function addBlockToTree(blocks: Block[], newBlock: Block, afterBlockId: string): Block[] {
  // Try top-level
  const idx = blocks.findIndex((b) => b.id === afterBlockId);
  if (idx !== -1) {
    const result = [...blocks];
    result.splice(idx + 1, 0, newBlock);
    return result;
  }
  // Recurse into children
  return blocks.map((block) => {
    if (!Array.isArray(block.children)) return block;
    const childIdx = (block.children as Block[]).findIndex((b) => b.id === afterBlockId);
    if (childIdx !== -1) {
      const newChildren = [...(block.children as Block[])];
      newChildren.splice(childIdx + 1, 0, newBlock);
      return { ...block, children: newChildren };
    }
    const updated = addBlockToTree(block.children as Block[], newBlock, afterBlockId);
    if (updated !== block.children) return { ...block, children: updated };
    return block;
  });
}

/** Append a child block inside a container (grid/section) by its id */
function addChildToContainer(blocks: Block[], containerId: string, newChild: Block): Block[] {
  return blocks.map((block) => {
    if (block.id === containerId && Array.isArray(block.children)) {
      return { ...block, children: [...(block.children as Block[]), newChild] };
    }
    if (Array.isArray(block.children)) {
      const updated = addChildToContainer(block.children as Block[], containerId, newChild);
      if (updated !== block.children) return { ...block, children: updated };
    }
    return block;
  });
}

export default function HomePage() {
  const router = useRouter();
  const hasInitialized = useRef(false);

  // State
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState(() => {
    if (typeof window === 'undefined') return '';
    try { return sessionStorage.getItem('champai_inputValue') || ''; } catch { return ''; }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [uiDocument, setUiDocument] = useState<UIDocumentType | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = sessionStorage.getItem('champai_uiDocument');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = sessionStorage.getItem('champai_editState');
      return saved ? JSON.parse(saved).selectedBlockId || null : null;
    } catch { return null; }
  });
  const [error, setError] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatWidth, setChatWidth] = useState(620);
  const [isResizing, setIsResizing] = useState(false);

  // Edit mode state - restored from sessionStorage to survive refreshes
  const [editMode, setEditMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = sessionStorage.getItem('champai_editState');
      return saved ? JSON.parse(saved).editMode === true : false;
    } catch { return false; }
  });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = sessionStorage.getItem('champai_editState');
      return saved ? JSON.parse(saved).hasUnsavedChanges === true : false;
    } catch { return false; }
  });
  const [isSaving, setIsSaving] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<{ type: 'block'; id: string } | { type: 'page' } | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = sessionStorage.getItem('champai_editState');
      return saved ? JSON.parse(saved).selectedTarget || null : null;
    } catch { return null; }
  });

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Refs to track latest state for beforeunload handler
  const editStateRef = useRef({ editMode, selectedTarget, selectedBlockId, hasUnsavedChanges });
  const uiDocRef = useRef(uiDocument);
  const inputRef = useRef(inputValue);

  // Keep refs in sync with state (runs after every render)
  useEffect(() => {
    editStateRef.current = { editMode, selectedTarget, selectedBlockId, hasUnsavedChanges };
    uiDocRef.current = uiDocument;
    inputRef.current = inputValue;
  });

  // === Undo/Redo History ===
  const historyRef = useRef<string[]>([]);
  const historyIdxRef = useRef(-1);
  const isUndoingRef = useRef(false);
  const historyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initialize history when entering edit mode
  useEffect(() => {
    if (editMode && uiDocument) {
      historyRef.current = [JSON.stringify(uiDocument)];
      historyIdxRef.current = 0;
    }
    if (!editMode) {
      historyRef.current = [];
      historyIdxRef.current = -1;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editMode]);

  // Track changes with debounce (batches rapid typing into one undo step)
  useEffect(() => {
    if (!editMode || !uiDocument) return;
    if (isUndoingRef.current) {
      isUndoingRef.current = false;
      return;
    }
    if (historyTimerRef.current) clearTimeout(historyTimerRef.current);
    historyTimerRef.current = setTimeout(() => {
      const snap = JSON.stringify(uiDocument);
      if (historyRef.current[historyIdxRef.current] === snap) return;
      // Truncate redo history
      historyRef.current = historyRef.current.slice(0, historyIdxRef.current + 1);
      historyRef.current.push(snap);
      historyIdxRef.current = historyRef.current.length - 1;
      // Cap at 50 entries
      if (historyRef.current.length > 50) {
        historyRef.current.shift();
        historyIdxRef.current--;
      }
    }, 400);
    return () => { if (historyTimerRef.current) clearTimeout(historyTimerRef.current); };
  }, [uiDocument, editMode]);

  const undo = useCallback(() => {
    // Flush any pending debounced save first
    if (historyTimerRef.current) {
      clearTimeout(historyTimerRef.current);
      historyTimerRef.current = null;
      if (uiDocRef.current) {
        const snap = JSON.stringify(uiDocRef.current);
        if (historyRef.current[historyIdxRef.current] !== snap) {
          historyRef.current = historyRef.current.slice(0, historyIdxRef.current + 1);
          historyRef.current.push(snap);
          historyIdxRef.current = historyRef.current.length - 1;
        }
      }
    }
    if (historyIdxRef.current <= 0) return;
    historyIdxRef.current--;
    isUndoingRef.current = true;
    setUiDocument(JSON.parse(historyRef.current[historyIdxRef.current]));
    setHasUnsavedChanges(true);
  }, []);

  const redo = useCallback(() => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    historyIdxRef.current++;
    isUndoingRef.current = true;
    setUiDocument(JSON.parse(historyRef.current[historyIdxRef.current]));
    setHasUnsavedChanges(true);
  }, []);

  // Keyboard: Ctrl+Z = undo, Ctrl+Shift+Z / Ctrl+Y = redo
  useEffect(() => {
    if (!editMode) return;
    const handler = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      // Let browser handle native undo inside text inputs
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((e.key === 'z' && e.shiftKey) || e.key === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [editMode, undo, redo]);

  // Save state to sessionStorage before page unloads (catches HMR reloads, navigation, etc.)
  useEffect(() => {
    const saveBeforeUnload = () => {
      try {
        if (uiDocRef.current) {
          sessionStorage.setItem('champai_uiDocument', JSON.stringify(uiDocRef.current));
        }
        sessionStorage.setItem('champai_editState', JSON.stringify(editStateRef.current));
        sessionStorage.setItem('champai_inputValue', inputRef.current);
      } catch (err) {
        console.error('[PERSIST] Failed to save state before unload:', err);
      }
    };

    window.addEventListener('beforeunload', saveBeforeUnload);
    // Also listen for pagehide (more reliable on mobile and some browsers)
    window.addEventListener('pagehide', saveBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', saveBeforeUnload);
      window.removeEventListener('pagehide', saveBeforeUnload);
    };
  }, []);

  // Track whether initial data load is complete
  const [appReady, setAppReady] = useState(false);

  // Initialize once on mount
  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const initializeApp = async () => {
      // Check for ssoToken from Google OAuth redirect
      const params = new URLSearchParams(window.location.search);
      const ssoToken = params.get('ssoToken');

      // Try to identify the user through multiple methods
      let resolvedUsername: string | null = null;

      console.log('=== HOME PAGE INIT ===');
      console.log('ssoToken:', ssoToken ? 'YES' : 'NO');
      console.log('localStorage.username:', localStorage.getItem('username'));

      // Method 1: SSO token in URL (from OAuth redirect)
      if (ssoToken) {
        window.history.replaceState({}, '', '/home');
        try {
          console.log('Trying SSO validation...');
          const response = await fetch(`${API_URL}/api/sso/validate?ssoToken=${encodeURIComponent(ssoToken)}`, {
            credentials: 'include',
          });
          const data = await response.json();
          console.log('SSO validate response:', data);
          if (data.success && data.user) {
            resolvedUsername = data.user.username;
            console.log('Method 1 (SSO) SUCCESS:', resolvedUsername);
          }
        } catch (err) {
          console.error('SSO validation failed:', err);
        }
      }

      // Method 2: localStorage (from form-based login)
      if (!resolvedUsername) {
        resolvedUsername = localStorage.getItem('username');
        if (resolvedUsername) console.log('Method 2 (localStorage) SUCCESS:', resolvedUsername);
      }

      // Method 3: Session cookie (from Google OAuth - cookie was set by server)
      if (!resolvedUsername) {
        try {
          console.log('Trying session cookie check...');
          const checkRes = await fetch(`${API_URL}/api/sso/check`, { credentials: 'include' });
          const checkData = await checkRes.json();
          console.log('Session check response:', checkData);
          if (checkData.authenticated && checkData.user) {
            resolvedUsername = checkData.user.username;
            console.log('Method 3 (cookie) SUCCESS:', resolvedUsername);
          }
        } catch (err) {
          console.error('Session check failed:', err);
        }
      }

      // No user found by any method - redirect to landing
      if (!resolvedUsername) {
        console.log('ALL METHODS FAILED - redirecting to landing page');
        router.push('/');
        return;
      }

      // Set username in localStorage and state
      console.log('User authenticated as:', resolvedUsername);
      localStorage.setItem('username', resolvedUsername);
      setUsername(resolvedUsername);

      // Restore current chat from localStorage
      const savedChatId = localStorage.getItem('currentChatId');

      // Load chats
      try {
        const res = await fetch(`${API_URL}/api/chats`, { credentials: 'include' });
        const data = await res.json();

        if (data.success) {
          setChats(data.chats);
          // Restore previous chat if it exists
          if (savedChatId) {
            const chatExists = data.chats.some((c: Chat) => c.id === parseInt(savedChatId));
            if (chatExists) {
              // Check if edit state was already restored from sessionStorage by state initializers
              let isInEditMode = false;
              let hasSessionUiDoc = false;
              try {
                const editStateStr = sessionStorage.getItem('champai_editState');
                if (editStateStr && editStateStr !== '{}') {
                  const editState = JSON.parse(editStateStr);
                  isInEditMode = editState.editMode === true;
                }
                const uiDocStr = sessionStorage.getItem('champai_uiDocument');
                hasSessionUiDoc = !!uiDocStr && uiDocStr !== 'null';
              } catch { /* ignore */ }

              // Load the saved chat (always need messages)
              const chatRes = await fetch(`${API_URL}/api/chats/${savedChatId}`, { credentials: 'include' });
              const chatData = await chatRes.json();
              if (chatData.success) {
                setCurrentChatId(parseInt(savedChatId));
                setMessages(chatData.messages.map((m: { id: number; role: 'user' | 'assistant'; content: string }) => ({
                  id: m.id,
                  role: m.role,
                  content: m.content,
                })));

                // If user was in edit mode AND we have a sessionStorage uiDoc, keep it
                // (state initializers already restored it from sessionStorage)
                if (isInEditMode && hasSessionUiDoc) {
                  console.log('[RESTORE] Keeping sessionStorage uiDocument (user was in edit mode)');
                } else {
                  setUiDocument(chatData.ui);
                  // If we weren't in edit mode, also ensure edit state is clean
                  setEditMode(false);
                  setSelectedTarget(null);
                  setSelectedBlockId(null);
                  setHasUnsavedChanges(false);
                }
              }
            }
          }
        }
      } catch (err) {
        console.error('Failed to load chats:', err);
      } finally {
        setIsLoadingChats(false);
        setAppReady(true);
      }
    };

    initializeApp();
  }, [router]);

  // Save current chat ID to localStorage
  useEffect(() => {
    if (currentChatId) {
      localStorage.setItem('currentChatId', currentChatId.toString());
    }
  }, [currentChatId]);

  // Persist ALL edit state to sessionStorage so it survives HMR/dev refreshes
  useEffect(() => {
    try {
      if (uiDocument) {
        sessionStorage.setItem('champai_uiDocument', JSON.stringify(uiDocument));
      }
      sessionStorage.setItem('champai_editState', JSON.stringify({
        editMode,
        selectedTarget,
        selectedBlockId,
        hasUnsavedChanges,
      }));
      sessionStorage.setItem('champai_inputValue', inputValue);
    } catch (err) {
      console.error('[PERSIST] Failed to save edit state:', err);
    }
  }, [uiDocument, editMode, selectedTarget, selectedBlockId, hasUnsavedChanges, inputValue]);

  // Edit state is restored via useState initializers (synchronous, before first render).
  // initializeApp skips overwriting uiDocument when user was in edit mode.

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle resize with text selection prevention
  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      e.preventDefault();
      const containerRect = containerRef.current.getBoundingClientRect();
      const newWidth = e.clientX - containerRect.left - 20;
      setChatWidth(Math.max(320, Math.min(700, newWidth)));
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };

    // Prevent text selection during resize
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
  }, [isResizing]);

  const loadChat = async (chatId: number) => {
    if (currentChatId === chatId) return;

    console.log('Loading chat:', chatId);

    try {
      setIsLoading(true);
      const response = await fetch(`${API_URL}/api/chats/${chatId}`, {
        credentials: 'include',
      });
      const data = await response.json();

      console.log('=== LOAD CHAT RESPONSE ===');
      console.log('Success:', data.success);
      console.log('Messages count:', data.messages?.length);
      console.log('Messages:', JSON.stringify(data.messages?.map((m: {role: string}) => m.role)));
      console.log('Has UI:', !!data.ui);
      console.log('UI blocks count:', data.ui?.blocks?.length);

      if (data.success) {
        const mappedMessages = data.messages.map((m: { id: number; role: 'user' | 'assistant'; content: string }) => ({
          id: m.id,
          role: m.role,
          content: m.content,
        }));
        console.log('Setting messages:', mappedMessages.length);
        console.log('Setting UI document:', !!data.ui);

        setCurrentChatId(chatId);
        setMessages(mappedMessages);
        setUiDocument(data.ui);
        setError(null);
        setEditMode(false);
        setSelectedTarget(null);
        setSelectedBlockId(null);
        setHasUnsavedChanges(false);
        sessionStorage.removeItem('champai_editState');

        console.log('State updated!');
      } else {
        console.error('Failed to load chat - server returned:', data.error);
        setError(data.error || 'Failed to load chat');
      }
    } catch (err) {
      console.error('Failed to load chat:', err);
      setError('Failed to load chat');
    } finally {
      setIsLoading(false);
    }
  };

  const createNewChat = async () => {
    try {
      const response = await fetch(`${API_URL}/api/chats`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await response.json();
      if (data.success) {
        setChats(prev => [data.chat, ...prev]);
        setCurrentChatId(data.chat.id);
        setMessages([]);
        setUiDocument(null);
        sessionStorage.removeItem('champai_uiDocument');
        sessionStorage.removeItem('champai_editState');
        setSelectedBlockId(null);
        setError(null);
        setEditMode(false);
        setSelectedTarget(null);
        setHasUnsavedChanges(false);
      }
    } catch (err) {
      console.error('Failed to create chat:', err);
    }
  };

  const deleteChat = async (chatId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Delete this chat?')) return;

    try {
      const response = await fetch(`${API_URL}/api/chats/${chatId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await response.json();
      if (data.success) {
        setChats(prev => prev.filter(c => c.id !== chatId));
        if (currentChatId === chatId) {
          setCurrentChatId(null);
          setMessages([]);
          setUiDocument(null);
        }
      }
    } catch (err) {
      console.error('Failed to delete chat:', err);
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;

    let chatId = currentChatId;
    if (!chatId) {
      try {
        const response = await fetch(`${API_URL}/api/chats`, {
          method: 'POST',
          credentials: 'include',
        });
        const data = await response.json();
        if (data.success) {
          chatId = data.chat.id;
          setChats(prev => [data.chat, ...prev]);
          setCurrentChatId(chatId);
        } else {
          setError('Failed to create chat');
          return;
        }
      } catch {
        setError('Failed to create chat');
        return;
      }
    }

    const userContent = inputValue.trim();
    setInputValue('');
    setIsLoading(true);
    setError(null);
    setStreamingText('');

    const tempUserMsg: Message = { id: Date.now(), role: 'user', content: userContent };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const startTime = performance.now();
      console.log('[TIMING] Sending message to:', `${API_URL}/api/chats/${chatId}/messages`);

      const response = await fetch(`${API_URL}/api/chats/${chatId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ content: userContent }),
      });

      console.log('[TIMING] Response started after', (performance.now() - startTime).toFixed(0), 'ms');
      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Response error:', errorText);
        setError(`Server error: ${response.status}`);
        return;
      }

      // Check if response is SSE stream
      const contentType = response.headers.get('content-type');

      if (contentType?.includes('text/event-stream')) {
        // Handle SSE streaming response
        console.log('Reading SSE stream...');

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        if (!reader) {
          setError('Failed to read response stream');
          return;
        }

        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            console.log('[TIMING] Stream complete after', (performance.now() - startTime).toFixed(0), 'ms');
            break;
          }

          buffer += decoder.decode(value, { stream: true });

          // Process complete SSE events
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; // Keep incomplete line in buffer

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                console.log('SSE Event:', data.type, data.message || '');

                if (data.type === 'text_delta') {
                  // AI is streaming its actual response text
                  setStreamingText(prev => prev + data.text);
                }

                if (data.type === 'status') {
                  // Fallback status message (if AI produces no text)
                  setStreamingText(data.message);
                }

                if (data.type === 'complete' && data.ui) {
                  console.log('[TIMING] UI received after', (performance.now() - startTime).toFixed(0), 'ms');
                  console.log('Setting UI document with', data.ui.blocks?.length, 'blocks');
                  setUiDocument(data.ui);
                  setSelectedBlockId(null);
                  setStreamingText('');
                  setEditMode(false);
                  setSelectedTarget(null);
                  setHasUnsavedChanges(false);
                  sessionStorage.removeItem('champai_editState');

                  // Update messages with assistant response
                  if (data.message) {
                    setMessages(prev => [
                      ...prev.filter(m => m.id !== tempUserMsg.id),
                      { id: tempUserMsg.id, role: 'user', content: userContent },
                      { id: data.message.id, role: 'assistant', content: data.message.content },
                    ]);
                  }

                  // Refresh chat list in background
                  fetch(`${API_URL}/api/chats`, { credentials: 'include' })
                    .then(res => res.json())
                    .then(chatsData => {
                      if (chatsData.success) setChats(chatsData.chats);
                    })
                    .catch(err => console.error('Failed to refresh chats:', err));
                }

                if (data.type === 'error') {
                  console.log('Error event:', data.error);
                  setError(data.error);
                  setStreamingText('');

                  // Update messages with error response
                  if (data.message) {
                    setMessages(prev => [
                      ...prev.filter(m => m.id !== tempUserMsg.id),
                      { id: tempUserMsg.id, role: 'user', content: userContent },
                      { id: data.message.id, role: 'assistant', content: data.message.content },
                    ]);
                  }
                }
              } catch (parseErr) {
                console.error('Failed to parse SSE event:', parseErr, line);
              }
            }
          }
        }
      } else {
        // Handle regular JSON response (fallback)
        const data = await response.json();
        console.log('JSON Response success:', data.success);

        if (data.ui) {
          console.log('[TIMING] Setting UI document after', (performance.now() - startTime).toFixed(0), 'ms');
          setUiDocument(data.ui);
          setSelectedBlockId(null);
        }

        if (data.message) {
          setMessages(prev => [
            ...prev.filter(m => m.id !== tempUserMsg.id),
            { id: tempUserMsg.id, role: 'user', content: userContent },
            { id: data.message.id, role: 'assistant', content: data.message.content },
          ]);
        }

        if (data.error) {
          setError(data.error);
        }
      }

    } catch (err) {
      console.error('Fetch error:', err);
      setError(`Network error: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
    } finally {
      console.log('[TIMING] Handler complete');
      setIsLoading(false);
      setStreamingText('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleBlockClick = (blockId: string) => {
    setSelectedBlockId(blockId);
    setSelectedTarget({ type: 'block', id: blockId });
    setEditMode(true);
  };

  const handlePageClick = () => {
    setSelectedBlockId(null);
    setSelectedTarget({ type: 'page' });
    setEditMode(true);
  };

  // Immutable update of a block in uiDocument (recursive - works for children too)
  const updateBlock = useCallback((blockId: string, updates: Record<string, unknown>) => {
    setUiDocument((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        blocks: updateBlockInTree(prev.blocks as Block[], blockId, updates),
      };
    });
    setHasUnsavedChanges(true);
  }, []);

  // Immutable update of page config
  const updatePage = useCallback((updates: Partial<UIDocumentType['page']>) => {
    setUiDocument((prev) => {
      if (!prev) return prev;
      return { ...prev, page: { ...prev.page, ...updates } };
    });
    setHasUnsavedChanges(true);
  }, []);

  // Add a new block (recursive - handles containers and children)
  const addBlock = useCallback((type: string, afterBlockId?: string) => {
    const newId = `block-${Date.now()}`;
    setUiDocument((prev) => {
      if (!prev) return prev;
      const newBlock = createDefaultBlock(newId, type);
      if (afterBlockId) {
        // If afterBlockId is a container (grid/section), add INSIDE it as last child
        const target = findBlockRecursive(prev.blocks as Block[], afterBlockId);
        if (target && Array.isArray(target.children)) {
          return { ...prev, blocks: addChildToContainer(prev.blocks as Block[], afterBlockId, newBlock as Block) };
        }
        // Otherwise insert as sibling (works for top-level AND nested children)
        return { ...prev, blocks: addBlockToTree(prev.blocks as Block[], newBlock as Block, afterBlockId) };
      }
      return { ...prev, blocks: [...prev.blocks, newBlock] };
    });
    // Auto-select the new block so editor fields appear immediately
    setSelectedBlockId(newId);
    setSelectedTarget({ type: 'block', id: newId });
    setHasUnsavedChanges(true);
  }, []);

  // Remove a block (recursive - works for children too)
  const removeBlock = useCallback((blockId: string) => {
    setUiDocument((prev) => {
      if (!prev) return prev;
      return { ...prev, blocks: removeBlockFromTree(prev.blocks as Block[], blockId) };
    });
    setSelectedTarget(null);
    setSelectedBlockId(null);
    setHasUnsavedChanges(true);
  }, []);

  // Move block up or down (recursive - works for children too)
  const moveBlock = useCallback((blockId: string, direction: 'up' | 'down') => {
    setUiDocument((prev) => {
      if (!prev) return prev;
      return { ...prev, blocks: moveBlockInTree(prev.blocks as Block[], blockId, direction) };
    });
    setHasUnsavedChanges(true);
  }, []);

  // Save changes to server
  const handleSaveChanges = useCallback(async () => {
    if (!currentChatId || !uiDocument || isSaving) return;
    setIsSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/chats/${currentChatId}/ui`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ uiDocument }),
      });
      const data = await response.json();
      if (data.success) {
        setHasUnsavedChanges(false);
      } else {
        setError(data.error || 'Failed to save changes');
      }
    } catch (err) {
      console.error('Save failed:', err);
      setError('Failed to save changes');
    } finally {
      setIsSaving(false);
    }
  }, [currentChatId, uiDocument, isSaving]);

  // Clear persisted edit state from sessionStorage
  const clearEditSessionState = () => {
    sessionStorage.removeItem('champai_editState');
  };

  // Exit edit mode
  const exitEditMode = useCallback(() => {
    if (hasUnsavedChanges) {
      if (!confirm('You have unsaved changes. Leave without saving?')) return;
    }
    setEditMode(false);
    setSelectedTarget(null);
    setSelectedBlockId(null);
    setHasUnsavedChanges(false);
    clearEditSessionState();
  }, [hasUnsavedChanges]);

  // Helper: create default block by type
  function createDefaultBlock(id: string, type: string): UIDocumentType['blocks'][0] {
    switch (type) {
      case 'header':
        return { id, type: 'header', name: 'New Heading', tagline: 'Subtitle', containerStyle: { textAlign: 'center', padding: '40px 20px' }, nameStyle: { fontSize: '40px', fontWeight: '700', color: '#ffffff' }, taglineStyle: { fontSize: '16px', color: 'rgba(255,255,255,0.7)' } };
      case 'bio':
        return { id, type: 'bio', content: 'New text content...', style: { fontSize: '16px', color: 'rgba(255,255,255,0.8)', textAlign: 'center', padding: '16px' } };
      case 'card':
        return { id, type: 'card', title: 'Card Title', content: 'Card description', containerStyle: { padding: '24px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }, titleStyle: { fontSize: '20px', fontWeight: '600', color: '#ffffff' }, contentStyle: { fontSize: '14px', color: 'rgba(255,255,255,0.7)' } };
      case 'tags':
        return { id, type: 'tags', items: ['Tag 1', 'Tag 2', 'Tag 3'], containerStyle: { display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', padding: '16px' }, tagStyle: { padding: '8px 16px', backgroundColor: 'rgba(255,255,255,0.1)', color: '#ffffff', borderRadius: '100px', fontSize: '13px' } };
      case 'links':
        return { id, type: 'links', items: [{ text: 'Link', url: '#', style: { padding: '12px 24px', backgroundColor: 'rgba(255,255,255,0.1)', color: '#ffffff', borderRadius: '8px', fontSize: '14px' } }], containerStyle: { display: 'flex', gap: '12px', justifyContent: 'center', padding: '16px', flexWrap: 'wrap' } };
      case 'social':
        return { id, type: 'social', links: [{ platform: 'Link', url: '#', style: { width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#ffffff', fontSize: '14px' } }], containerStyle: { display: 'flex', gap: '12px', justifyContent: 'center', padding: '16px' } };
      case 'grid':
        return { id, type: 'grid', columns: 3, containerStyle: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', padding: '16px' }, children: [] };
      case 'section':
        return { id, type: 'section', title: 'New Section', containerStyle: { padding: '24px', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '16px' }, titleStyle: { fontSize: '24px', fontWeight: '600', color: '#ffffff', marginBottom: '16px' }, children: [] };
      case 'divider':
        return { id, type: 'divider', style: { borderTop: '1px solid rgba(255,255,255,0.1)', margin: '12px 0' } };
      case 'spacer':
        return { id, type: 'spacer', height: '32px' };
      default:
        return { id, type: 'bio', content: 'New block', style: { fontSize: '16px', color: 'rgba(255,255,255,0.8)' } };
    }
  }

  const handleExportJSON = () => {
    if (!uiDocument) return;
    const json = JSON.stringify(uiDocument, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ui-${uiDocument.page.title || 'design'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPNG = async () => {
    if (!uiDocument || !canvasRef.current) return;
    try {
      const canvas = await html2canvas(canvasRef.current, {
        backgroundColor: null,
        useCORS: true,
        scale: 2, // High resolution
      });

      // Use File System Access API to bypass Chrome HTTP warning
      if ('showSaveFilePicker' in window) {
        const blob = await new Promise<Blob>((resolve) =>
          canvas.toBlob((b) => resolve(b!), 'image/png')
        );
        try {
          const handle = await (window as unknown as { showSaveFilePicker: (opts: unknown) => Promise<FileSystemFileHandle> }).showSaveFilePicker({
            suggestedName: `${uiDocument.page.title || 'design'}.png`,
            types: [{ description: 'PNG Image', accept: { 'image/png': ['.png'] } }],
          });
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          return;
        } catch {
          return; // User cancelled
        }
      }

      // Fallback: trigger download via data URI
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${uiDocument.page.title || 'design'}.png`;
      a.click();
    } catch (err) {
      console.error('PNG export failed:', err);
      setError('Failed to export as PNG');
    }
  };

  const handleExportHTML = async () => {
    if (!uiDocument) return;
    const html = generateHTML(uiDocument);
    const fileName = `${uiDocument.page.title || 'design'}.html`;

    // Use File System Access API to bypass Chrome's HTTP download warning
    if ('showSaveFilePicker' in window) {
      try {
        const handle = await (window as unknown as { showSaveFilePicker: (opts: unknown) => Promise<FileSystemFileHandle> }).showSaveFilePicker({
          suggestedName: fileName,
          types: [{ description: 'HTML File', accept: { 'text/html': ['.html'] } }],
        });
        const writable = await handle.createWritable();
        await writable.write(html);
        await writable.close();
        return;
      } catch {
        return; // User cancelled
      }
    }

    // Fallback: data URI download
    const dataUri = 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
    const a = document.createElement('a');
    a.href = dataUri;
    a.download = fileName;
    a.click();
  };

  const [copied, setCopied] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const handleShareLink = async () => {
    if (!currentChatId) return;
    try {
      // Request a share token from the server
      const res = await fetch(`${API_URL}/api/chats/${currentChatId}/share-token`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (!data.success || !data.shareToken) {
        setError('Failed to generate share link');
        return;
      }
      const shareUrl = `${window.location.origin}/share/${data.shareToken}`;

      // Copy to clipboard (with fallback for HTTP sites)
      let copySuccess = false;
      try {
        await navigator.clipboard.writeText(shareUrl);
        copySuccess = true;
      } catch {
        // Clipboard API fails on non-HTTPS - use fallback
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copySuccess = document.execCommand('copy');
        document.body.removeChild(textarea);
      }

      if (copySuccess) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        // Last resort: show the URL in a prompt
        window.prompt('Copy this share link:', shareUrl);
      }
    } catch {
      setError('Failed to generate share link');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('username');
    localStorage.removeItem('sessionToken');
    router.push('/');
  };

  return (
    <div className="home-container">
      {/* Top Header */}
      <div className="top-bar">
        <h1 className="logo">ChampAI</h1>
        <div className="user-section">
          {username && (
            <div>
              <button className="user-button" onClick={() => setShowUserMenu(!showUserMenu)}>
                <span className="user-avatar">{username[0].toUpperCase()}</span>
                <span>{username}</span>
              </button>
              {showUserMenu && (
                <div className="user-dropdown">
                  <button className="dropdown-item" onClick={() => { setShowUserMenu(false); router.push('/profile'); }}>
                    Profile
                  </button>
                  <button className="dropdown-item" style={{ color: '#ef4444' }} onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content" ref={containerRef}>
        {/* History Toggle */}
        <button className="history-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
          History
        </button>

        {/* Sidebar */}
        <div className={`sidebar ${sidebarOpen ? 'open' : ''}`} onMouseLeave={() => setSidebarOpen(false)}>
          <div className="sidebar-header">
            <span className="sidebar-title">Chat History</span>
            <button className="close-sidebar" onClick={() => setSidebarOpen(false)}>×</button>
          </div>
          <button className="new-chat-button" onClick={() => { createNewChat(); setSidebarOpen(false); }}>
            + New Chat
          </button>
          <div className="chat-list">
            {isLoadingChats ? (
              <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '13px', textAlign: 'center', padding: '20px' }}>Loading...</p>
            ) : chats.length === 0 ? (
              <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px', textAlign: 'center', padding: '20px' }}>No chats yet</p>
            ) : (
              chats.map((chat) => (
                <div
                  key={chat.id}
                  className={`chat-item ${currentChatId === chat.id ? 'active' : ''}`}
                  onClick={() => { loadChat(chat.id); setSidebarOpen(false); }}
                >
                  <span className="chat-title-text">{chat.title}</span>
                  <button className="delete-btn" onClick={(e) => deleteChat(chat.id, e)}>×</button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Workspace */}
        <div className="workspace">
          {/* Chat Section / Edit Panel */}
          <div className="chat-section" style={{ width: chatWidth }}>
            {editMode && uiDocument ? (
              <EditPanel
                selectedTarget={selectedTarget}
                blocks={uiDocument.blocks}
                page={uiDocument.page}
                hasUnsavedChanges={hasUnsavedChanges}
                onUpdateBlock={updateBlock}
                onUpdatePage={updatePage}
                onAddBlock={addBlock}
                onRemoveBlock={removeBlock}
                onMoveBlock={moveBlock}
                onSave={handleSaveChanges}
                onBack={exitEditMode}
                onUndo={undo}
                onRedo={redo}
                isSaving={isSaving}
              />
            ) : (
              <>
                <div className="chat-header">
                  <h2 className="chat-header-title">AI UI Generator</h2>
                  <p className="chat-subtitle">Describe your page and I&apos;ll create it</p>
                </div>

                <div className="messages-container">
                  {messages.length === 0 && !currentChatId && appReady && (
                    <div className="empty-state">
                      <p style={{ fontSize: '15px', fontWeight: 500, marginBottom: '10px' }}>Start creating!</p>
                      <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>Try: &quot;Create a portfolio for John&quot;</p>
                    </div>
                  )}

                  {!appReady && messages.length === 0 && (
                    <div className="empty-state">
                      <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)' }}>Loading...</p>
                    </div>
                  )}

                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`message ${message.role === 'user' ? 'user-message' : 'assistant-message'}`}
                    >
                      <span className="message-role">{message.role === 'user' ? 'You' : 'AI'}</span>
                      <p className="message-content">{message.content}</p>
                    </div>
                  ))}

                  {isLoading && (
                    <div className="message assistant-message">
                      <span className="message-role">AI</span>
                      <div className="message-content streaming-text">
                        {streamingText || <span className="stream-cursor">Thinking...</span>}
                        {streamingText && <span className="stream-cursor">|</span>}
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                <div className="input-container">
                  <textarea
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Describe your page..."
                    className="input-textarea"
                    rows={2}
                    disabled={isLoading}
                  />
                  <button onClick={handleSend} disabled={isLoading || !inputValue.trim()} className="send-button">
                    {isLoading ? '...' : 'Send'}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Resizer */}
          <div className="resizer" onMouseDown={() => setIsResizing(true)} />

          {/* Preview Section */}
          <div className="canvas-section">
            <div className="canvas-header">
              <h2 className="canvas-title">Preview</h2>
              {uiDocument && (
                <div className="canvas-actions">
                  <button onClick={handleShareLink} className="export-button share-btn">
                    {copied ? 'Copied!' : 'Share'}
                  </button>
                  <div className="export-dropdown-wrapper">
                    <button onClick={() => setShowExportMenu(!showExportMenu)} className="export-button">
                      Export ▾
                    </button>
                    {showExportMenu && (
                      <div className="export-dropdown" onMouseLeave={() => setShowExportMenu(false)}>
                        <button onClick={() => { handleExportPNG(); setShowExportMenu(false); }}>PNG Image</button>
                        <button onClick={() => { handleExportHTML(); setShowExportMenu(false); }}>HTML File</button>
                        <button onClick={() => { handleExportJSON(); setShowExportMenu(false); }}>JSON Data</button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="canvas-container" ref={canvasRef}>
              {uiDocument ? (
                <UIRenderer
                  document={uiDocument}
                  onBlockClick={handleBlockClick}
                  onPageClick={handlePageClick}
                  selectedBlockId={selectedBlockId}
                />
              ) : (
                <div className="canvas-empty">
                  <p>{appReady ? 'Your generated UI will appear here' : 'Loading...'}</p>
                </div>
              )}
            </div>

            {error && <p className="error-text">{error}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
