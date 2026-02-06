'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UIRenderer } from '@/components/blocks/UIRenderer';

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

export default function HomePage() {
  const router = useRouter();
  const hasInitialized = useRef(false);

  // State
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamStatus, setStreamStatus] = useState<string | null>(null);
  const [uiDocument, setUiDocument] = useState<UIDocumentType | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatWidth, setChatWidth] = useState(350);
  const [isResizing, setIsResizing] = useState(false);

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize once on mount
  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const initializeApp = async () => {
      // Check for ssoToken from Google OAuth redirect
      const params = new URLSearchParams(window.location.search);
      const ssoToken = params.get('ssoToken');

      if (ssoToken) {
        // Clean URL (remove ssoToken)
        window.history.replaceState({}, '', '/home');

        try {
          // Validate ssoToken and get user info
          const response = await fetch(`${API_URL}/api/sso/validate?ssoToken=${encodeURIComponent(ssoToken)}`, {
            credentials: 'include',
          });
          const data = await response.json();

          if (data.success && data.user) {
            localStorage.setItem('username', data.user.username);
            setUsername(data.user.username);
          } else {
            router.push('/');
            return;
          }
        } catch (err) {
          console.error('SSO validation failed:', err);
          router.push('/');
          return;
        }
      } else {
        const storedUsername = localStorage.getItem('username');
        if (!storedUsername) {
          router.push('/');
          return;
        }
        setUsername(storedUsername);
      }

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
              // Load the saved chat
              const chatRes = await fetch(`${API_URL}/api/chats/${savedChatId}`, { credentials: 'include' });
              const chatData = await chatRes.json();
              if (chatData.success) {
                setCurrentChatId(parseInt(savedChatId));
                setMessages(chatData.messages.map((m: { id: number; role: 'user' | 'assistant'; content: string }) => ({
                  id: m.id,
                  role: m.role,
                  content: m.content,
                })));
                setUiDocument(chatData.ui);
              }
            }
          }
        }
      } catch (err) {
        console.error('Failed to load chats:', err);
      } finally {
        setIsLoadingChats(false);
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
      setChatWidth(Math.max(280, Math.min(600, newWidth)));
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
        setSelectedBlockId(null);
        setError(null);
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
    setStreamStatus(null);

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

                if (data.type === 'status') {
                  setStreamStatus(data.message);
                }

                if (data.type === 'complete' && data.ui) {
                  console.log('[TIMING] UI received after', (performance.now() - startTime).toFixed(0), 'ms');
                  console.log('Setting UI document with', data.ui.blocks?.length, 'blocks');
                  setUiDocument(data.ui);
                  setSelectedBlockId(null);
                  setStreamStatus(null);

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
                  setStreamStatus(null);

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
      setStreamStatus(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleBlockClick = (blockId: string) => {
    setSelectedBlockId(blockId === selectedBlockId ? null : blockId);
  };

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
          {/* Chat Section */}
          <div className="chat-section" style={{ width: chatWidth }}>
            <div className="chat-header">
              <h2 className="chat-header-title">AI UI Generator</h2>
              <p className="chat-subtitle">Describe your page and I'll create it</p>
            </div>

            <div className="messages-container">
              {messages.length === 0 && !currentChatId && (
                <div className="empty-state">
                  <p style={{ fontSize: '15px', fontWeight: 500, marginBottom: '10px' }}>Start creating!</p>
                  <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>Try: "Create a portfolio for John"</p>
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
                  <p className="message-content">{streamStatus || 'Generating...'}</p>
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
          </div>

          {/* Resizer */}
          <div className="resizer" onMouseDown={() => setIsResizing(true)} />

          {/* Preview Section */}
          <div className="canvas-section">
            <div className="canvas-header">
              <h2 className="canvas-title">Preview</h2>
              {uiDocument && (
                <button onClick={handleExportJSON} className="export-button">Export JSON</button>
              )}
            </div>

            <div className="canvas-container">
              {uiDocument ? (
                <UIRenderer
                  document={uiDocument}
                  onBlockClick={handleBlockClick}
                  selectedBlockId={selectedBlockId}
                />
              ) : (
                <div className="canvas-empty">
                  <p>Your generated UI will appear here</p>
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
