import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CodeBlock from '../CodeBlock';
import {
  fetchUserChats,
  createNewChatSession,
  fetchChatMessages,
  sendVaultChatMessage,
  renameChatSession,
  togglePin,
  deleteChatSession,
  searchVaultMessages,
} from '../../api/vaultApi';
import {
  Send,
  Paperclip,
  Sparkles,
  AlertCircle,
  Trash2,
  Bot,
  User,
  Plus,
  Pin,
  PinOff,
  MessageSquare,
  PanelLeftClose,
  PanelLeft,
  Pencil,
  CheckCircle2,
  Search,
  X,
  Download,
} from 'lucide-react';

const SLASH_COMMANDS = [
  { command: '/explain', label: 'Explain', desc: 'Step-by-step structural breakdown of code or logic' },
  { command: '/refactor', label: 'Refactor', desc: 'Clean architecture & unified diff without changing behavior' },
  { command: '/optimize', label: 'Optimize', desc: 'Big-O complexity analysis & performance improvements' },
  { command: '/test', label: 'Test', desc: 'Generate unit & integration tests for your code' },
];

export default function AuraVault() {
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('mini');
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingChats, setLoadingChats] = useState(true);
  const [error, setError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedSlashIndex, setSelectedSlashIndex] = useState(0);
  const [slashDismissed, setSlashDismissed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const inputRef = useRef(null);

  const selectChat = async (chatTokenOrId) => {
    setActiveChatId(chatTokenOrId);
    setError(null);
    try {
      setLoading(true);
      const data = await fetchChatMessages(chatTokenOrId);
      if (data.success) {
        setMessages(data.messages);
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
      setError('Could not load chat messages.');
    } finally {
      setLoading(false);
    }
  };

  const loadChats = async (selectFirst = true) => {
    try {
      setLoadingChats(true);
      const data = await fetchUserChats();
      if (data.success) {
        setChats(data.chats);
        if (selectFirst && data.chats.length > 0 && !activeChatId) {
          const first = data.chats[0];
          selectChat(first.token || first.id);
        }
      }
    } catch (err) {
      console.error('Failed to load chats:', err);
    } finally {
      setLoadingChats(false);
    }
  };

  useEffect(() => {
    loadChats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNewChat = async () => {
    try {
      const data = await createNewChatSession('New Conversation');
      if (data.success) {
        const newIdentifier = data.chat.token || data.chat.id;
        setChats((prev) => [data.chat, ...prev]);
        setActiveChatId(newIdentifier);
        setMessages([]);
        setError(null);
      }
    } catch (err) {
      console.error('Failed to create new chat:', err);
    }
  };

  const handleRenameChat = async (chatTokenOrId, newTitle) => {
    try {
      const data = await renameChatSession(chatTokenOrId, newTitle);
      if (data.success) {
        setChats((prev) =>
          prev.map((c) => {
            const isMatch = c.token === chatTokenOrId || c.id === chatTokenOrId;
            return isMatch ? { ...c, title: newTitle } : c;
          })
        );
      }
    } catch (err) {
      console.error('Failed to rename chat:', err);
    }
  };

  const handleTogglePin = async (e, chatTokenOrId) => {
    e.stopPropagation();
    try {
      const data = await togglePin(chatTokenOrId);
      if (data.success) {
        setChats((prev) =>
          prev
            .map((c) =>
              c.token === chatTokenOrId || c.id === chatTokenOrId
                ? { ...c, is_pinned: data.isPinned }
                : c
            )
            .sort((a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0))
        );
      }
    } catch (err) {
      console.error('Failed to toggle pin:', err);
    }
  };

  const handleDeleteChat = async (e, chatTokenOrId) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation?')) return;

    try {
      const data = await deleteChatSession(chatTokenOrId);
      if (data.success) {
        const remaining = chats.filter(
          (c) => c.token !== chatTokenOrId && c.id !== chatTokenOrId
        );
        setChats(remaining);
        if (activeChatId === chatTokenOrId) {
          if (remaining.length > 0) {
            const next = remaining[0];
            selectChat(next.token || next.id);
          } else {
            setActiveChatId(null);
            setMessages([]);
          }
        }
      }
    } catch (err) {
      console.error('Failed to delete chat:', err);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachments((prev) => [
          ...prev,
          {
            name: file.name,
            mimeType: file.type || 'application/octet-stream',
            base64: reader.result,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (!file) continue;

        const reader = new FileReader();
        reader.onloadend = () => {
          setAttachments((prev) => [
            ...prev,
            {
              name: `screenshot_${Date.now()}.png`,
              mimeType: file.type || 'image/png',
              base64: reader.result,
            },
          ]);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const removeAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!input.trim() && attachments.length === 0) return;
    if (loading) return;

    const userText = input.trim();
    const userAttachments = [...attachments];

    const tempUserMsg = {
      role: 'user',
      text: userText,
      attachments: userAttachments.map((a) => ({ name: a.name })),
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    setInput('');
    setAttachments([]);
    setLoading(true);
    setError(null);

    try {
      const res = await sendVaultChatMessage({
        chatId: activeChatId,
        prompt: userText,
        mode,
        attachments: userAttachments,
      });

      if (res?.success) {
        const nextId = res.token || res.chatId;
        if (res.isNewChat || !activeChatId) {
          setActiveChatId(nextId);
        }

        // Detect rename from explicit response flags or assistant confirmation message
        let detectedNewTitle = res.renamedTitle || res.updatedTitle || res.title;
        if (!detectedNewTitle && res.assistantMessage?.text) {
          const renameMatch = res.assistantMessage.text.match(/renamed to ["'“](.+?)["'”]/i);
          if (renameMatch && renameMatch[1]) {
            detectedNewTitle = renameMatch[1].trim();
          }
        }

        // Instantly update the sidebar item
        if (detectedNewTitle) {
          setChats((prev) =>
            prev.map((c) => {
              const isMatch =
                c.token === activeChatId ||
                c.id === activeChatId ||
                c.id === res.chatId ||
                c.token === res.token;
              return isMatch ? { ...c, title: detectedNewTitle } : c;
            })
          );
        } else {
          // Re-sync chats in the background for first-turn auto-titling
          setTimeout(() => loadChats(false), 2500);
        }

        setMessages((prev) => [...prev, res.assistantMessage]);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to connect to Aura Vault engine.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        const data = await searchVaultMessages(trimmed);
        if (!cancelled && data.success) {
          setSearchResults(data.results || []);
        }
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const handleExportMarkdown = () => {
    if (messages.length === 0) return;
    const activeChat = chats.find((c) => (c.token || c.id) === activeChatId || c.id === activeChatId);
    const title = activeChat?.title || 'Aura Vault Conversation';
    const safeFileName = title.replace(/[^a-z0-9-_]+/gi, '_').replace(/^_+|_+$/g, '').toLowerCase() || 'aura-vault-chat';

    const lines = [
      `# ${title}`,
      ``,
      `Exported from Aura Vault on ${new Date().toLocaleString()}`,
      ``,
      `---`,
      ``,
      ...messages.flatMap((m) => [
        `### ${m.role === 'user' ? 'User' : 'Aura Vault'}`,
        ``,
        m.text || '',
        ``,
      ]),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeFileName}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const pinnedChats = chats.filter((c) => c.is_pinned);
  const recentChats = chats.filter((c) => !c.is_pinned);

  return (
    <div className="flex h-screen w-screen bg-[#0b0f17] text-slate-100 antialiased font-sans overflow-hidden">
      {/* Sidebar for Cloud Chat History */}
      <aside
        className={`${
          sidebarOpen ? 'w-72' : 'w-0'
        } transition-all duration-200 border-r border-slate-800/80 bg-[#0e131f] flex flex-col shrink-0 overflow-hidden relative`}
      >
        {/* Brand Header */}
        <div className="h-14 px-4 border-b border-slate-800/80 flex items-center justify-between shrink-0 bg-[#0e131f]">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.9)]" />
            <span className="font-semibold text-sm tracking-tight text-white">Aura Workspace</span>
          </div>
          <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-400 border border-slate-700/50">
            v1.0
          </span>
        </div>

        {/* New Chat & Search Area */}
        <div className="p-3.5 border-b border-slate-800/80 space-y-2.5">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition hover:shadow-indigo-500/20"
          >
            <Plus size={15} />
            <span>New Chat</span>
          </button>

          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search messages..."
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-8 pr-7 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Chat History List / Search Results */}
        <div className="flex-1 overflow-y-auto p-2 space-y-4">
          {searchQuery.trim() ? (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-400 font-mono">
                {searching ? 'Searching...' : `Search Results (${searchResults.length})`}
              </div>
              <div className="space-y-1 mt-1">
                {!searching && searchResults.length === 0 ? (
                  <div className="px-3 py-6 text-center text-xs text-slate-500">No matching messages found.</div>
                ) : (
                  searchResults.map((item) => (
                    <button
                      key={`${item.chat_id}-${item.message_id}`}
                      type="button"
                      onClick={() => {
                        selectChat(item.token || item.chat_id);
                        setSearchQuery('');
                        setSearchResults([]);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl border border-transparent hover:bg-slate-800/60 hover:border-slate-700/60 transition space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-200 truncate">{item.title}</span>
                        <span className="text-[10px] uppercase font-mono text-slate-500 shrink-0">{item.role}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-2">{item.snippet}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : loadingChats ? (
            <div className="p-4 text-center text-xs text-slate-500 font-mono">Loading history...</div>
          ) : (
            <>
              {pinnedChats.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-400 font-mono flex items-center gap-1.5">
                    <Pin size={10} />
                    <span>Pinned</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {pinnedChats.map((chat) => {
                      const identifier = chat.token || chat.id;
                      return (
                        <ChatItem
                          key={chat.id}
                          chat={chat}
                          active={activeChatId === identifier || activeChatId === chat.id}
                          onSelect={() => selectChat(identifier)}
                          onRename={handleRenameChat}
                          onPin={(e) => handleTogglePin(e, identifier)}
                          onDelete={(e) => handleDeleteChat(e, identifier)}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                  Recent Sessions
                </div>
                <div className="space-y-0.5 mt-1">
                  {recentChats.length === 0 && pinnedChats.length === 0 ? (
                    <div className="px-3 py-6 text-center text-xs text-slate-500">No chat history yet.</div>
                  ) : (
                    recentChats.map((chat) => {
                      const identifier = chat.token || chat.id;
                      return (
                        <ChatItem
                          key={chat.id}
                          chat={chat}
                          active={activeChatId === identifier || activeChatId === chat.id}
                          onSelect={() => selectChat(identifier)}
                          onRename={handleRenameChat}
                          onPin={(e) => handleTogglePin(e, identifier)}
                          onDelete={(e) => handleDeleteChat(e, identifier)}
                        />
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* Main Studio */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="h-14 px-5 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white transition"
              title="Toggle sidebar"
            >
              {sidebarOpen ? <PanelLeftClose size={16} /> : <PanelLeft size={16} />}
            </button>

            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                <Sparkles size={16} />
              </div>
              <h1 className="text-sm font-semibold text-white tracking-tight">Aura Vault</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleExportMarkdown}
                title="Export conversation as Markdown"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white hover:border-slate-700 transition"
              >
                <Download size={13} />
                <span className="hidden sm:inline">Export .md</span>
              </button>
            )}

            <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setMode('mini')}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                mode === 'mini' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Flash (Mini)
            </button>
            <button
              type="button"
              onClick={() => setMode('pro')}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                mode === 'pro' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Reasoning (Pro)
            </button>
            </div>
          </div>
        </header>

        {/* Chat Scroll View */}
        <main className="flex-1 overflow-y-auto custom-vault-scrollbar">
          <div className="max-w-4xl w-full mx-auto px-4 py-6 space-y-6">
            {messages.length === 0 ? (
              <div className="h-[calc(100vh-190px)] flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <Sparkles size={24} />
                </div>
                <h3 className="text-base font-semibold text-slate-200">Aura Vault Ready</h3>
                <p className="text-xs text-slate-400 max-w-sm">
                  Ask architectural questions, debug code, or attach files to get started.
                </p>
              </div>
            ) : (
              messages.map((msg, i) => {
                const isUser = msg.role === 'user';
                return (
                  <div key={i} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    {!isUser && (
                      <div className="w-8 h-8 rounded-xl bg-indigo-950/80 border border-indigo-800/60 flex items-center justify-center text-indigo-400 shrink-0 mt-0.5">
                        <Bot size={16} />
                      </div>
                    )}

                    <div className={`max-w-[80%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
                      {msg.attachments?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-1.5">
                          {msg.attachments.map((file, idx) => (
                            <span
                              key={idx}
                              className="text-[11px] bg-slate-800/80 border border-slate-700 px-2 py-0.5 rounded-md text-slate-300 flex items-center gap-1"
                            >
                              <Paperclip size={10} className="text-indigo-400" />
                              {file.name}
                            </span>
                          ))}
                        </div>
                      )}

                      <div
                        className={`rounded-2xl px-4 py-3 text-sm shadow-sm ${
                          isUser
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-900/90 border border-slate-800 text-slate-200 vault-markdown'
                        }`}
                      >
                        {isUser ? (
                          <div className="whitespace-pre-wrap">{msg.text}</div>
                        ) : (
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              code({ className, children, ...props }) {
                                const codeText = String(children).replace(/\n$/, '');
                                const match = /language-(\w+)/.exec(className || '');
                                const isBlock = Boolean(match) || codeText.includes('\n');
                                return isBlock ? (
                                  <CodeBlock
                                    language={match?.[1] || 'plaintext'}
                                    value={codeText}
                                    {...props}
                                  />
                                ) : (
                                  <code
                                    className="px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 font-mono text-xs"
                                    {...props}
                                  >
                                    {children}
                                  </code>
                                );
                              },
                            }}
                          >
                            {msg.text}
                          </ReactMarkdown>
                        )}
                      </div>

                      {!isUser && msg.modelTier && (
                        <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-1 px-1 font-mono">
                          <CheckCircle2 size={11} className="text-emerald-500" />
                          <span>Engine: {msg.modelTier === 'pro' ? 'Aura Pro' : 'Aura Mini'}</span>
                          {msg.isFailOver && <span className="text-amber-400 font-sans font-medium">(Backup)</span>}
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0 mt-0.5">
                        <User size={16} />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {loading && (
              <div className="flex gap-3 justify-start items-start">
                <div className="w-8 h-8 rounded-xl bg-indigo-950/80 border border-indigo-800/60 flex items-center justify-center text-indigo-400 shrink-0 mt-0.5 animate-pulse">
                  <Bot size={16} />
                </div>
                <div className="rounded-2xl px-4 py-3 bg-slate-900/90 border border-slate-800 flex items-center min-h-[40px]">
                  <div className="flex items-center gap-1 h-3">
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                    <span className="typing-dot"></span>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>
        </main>

        {/* Attachments Preview */}
        {attachments.length > 0 && (
          <div className="max-w-4xl w-full mx-auto px-4 py-2 flex gap-2 border-t border-slate-800/60 bg-slate-900/40 overflow-x-auto">
            {attachments.map((file, i) => (
              <div
                key={i}
                className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-lg text-xs text-slate-300"
              >
                <Paperclip size={12} className="text-indigo-400" />
                <span className="max-w-[120px] truncate">{file.name}</span>
                <button onClick={() => removeAttachment(i)} className="text-slate-500 hover:text-rose-400 ml-1">
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <footer className="p-4 border-t border-slate-800/80 bg-slate-900/40 shrink-0 relative">
          {(() => {
            const slashToken = input.startsWith('/') && !input.includes(' ') ? input.toLowerCase() : null;
            const filteredCommands =
              slashToken && !slashDismissed
                ? SLASH_COMMANDS.filter((c) => c.command.startsWith(slashToken))
                : [];
            const activeIndex = filteredCommands.length > 0 ? selectedSlashIndex % filteredCommands.length : 0;

            const applySlashCommand = (cmd) => {
              setInput(`${cmd} `);
              setSlashDismissed(false);
              setSelectedSlashIndex(0);
              inputRef.current?.focus();
            };

            return (
              <div className="max-w-4xl mx-auto relative">
                {filteredCommands.length > 0 && (
                  <div className="absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-slate-800 bg-slate-900/95 backdrop-blur-md shadow-2xl overflow-hidden z-30">
                    <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-800/80">
                      Slash Commands
                    </div>
                    {filteredCommands.map((item, idx) => (
                      <button
                        key={item.command}
                        type="button"
                        onClick={() => applySlashCommand(item.command)}
                        className={`w-full px-3.5 py-2 flex items-center justify-between text-left text-xs transition ${
                          idx === activeIndex
                            ? 'bg-indigo-600/20 text-white'
                            : 'text-slate-300 hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono font-semibold text-indigo-400">{item.command}</span>
                          <span className="text-slate-400">{item.desc}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">Tab / Enter</span>
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
                  <input type="file" ref={fileInputRef} onChange={handleFileUpload} multiple className="hidden" />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white transition disabled:opacity-30"
                    title="Attach files"
                  >
                    <Paperclip size={16} />
                  </button>

                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      setSlashDismissed(false);
                      setSelectedSlashIndex(0);
                    }}
                    onKeyDown={(e) => {
                      if (filteredCommands.length === 0) return;
                      if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        setSelectedSlashIndex((prev) => (prev + 1) % filteredCommands.length);
                      } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        setSelectedSlashIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
                      } else if (e.key === 'Tab' || e.key === 'Enter') {
                        e.preventDefault();
                        applySlashCommand(filteredCommands[activeIndex].command);
                      } else if (e.key === 'Escape') {
                        setSlashDismissed(true);
                      }
                    }}
                    onPaste={handlePaste}
                    disabled={loading}
                    placeholder={
                      loading
                        ? 'Aura Vault is responding...'
                        : 'Ask Aura Vault, type / for commands (/explain, /refactor, /optimize, /test)...'
                    }
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
                  />

                  <button
                    type="submit"
                    disabled={loading || (!input.trim() && attachments.length === 0)}
                    className="p-2.5 rounded-xl bg-indigo-600 text-white disabled:opacity-30 hover:bg-indigo-500 transition"
                  >
                    <Send size={16} />
                  </button>
                </form>
              </div>
            );
          })()}
        </footer>
      </div>
    </div>
  );
}

function ChatItem({ chat, active, onSelect, onRename, onPin, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [titleInput, setTitleInput] = useState(chat.title);

  const startEditing = (e) => {
    e?.stopPropagation();
    setTitleInput(chat.title);
    setIsEditing(true);
  };

  const saveTitle = () => {
    setIsEditing(false);
    if (titleInput.trim() && titleInput.trim() !== chat.title) {
      onRename(chat.token || chat.id, titleInput.trim());
    } else {
      setTitleInput(chat.title);
    }
  };

  return (
    <div
      onClick={onSelect}
      className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition ${
        active
          ? 'bg-slate-800/90 text-white font-medium shadow-sm border border-indigo-500/30'
          : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200 border border-transparent'
      }`}
    >
      <div className="flex items-center gap-2 truncate pr-2 flex-1">
        <MessageSquare size={13} className={active ? 'text-indigo-400 shrink-0' : 'text-slate-500 shrink-0'} />
        {isEditing ? (
          <input
            autoFocus
            type="text"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveTitle();
              if (e.key === 'Escape') {
                setIsEditing(false);
                setTitleInput(chat.title);
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-950 border border-indigo-500 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none w-full"
          />
        ) : (
          <span onDoubleClick={startEditing} className="truncate" title="Double click or click pencil to rename">
            {chat.title}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          onClick={startEditing}
          title="Rename conversation"
          className="p-1 text-slate-400 hover:text-indigo-400 rounded transition"
        >
          <Pencil size={11} />
        </button>
        <button
          onClick={onPin}
          title={chat.is_pinned ? 'Unpin' : 'Pin'}
          className="p-1 text-slate-400 hover:text-indigo-400 rounded transition"
        >
          {chat.is_pinned ? <PinOff size={11} /> : <Pin size={11} />}
        </button>
        <button
          onClick={onDelete}
          title="Delete Chat"
          className="p-1 text-slate-400 hover:text-rose-400 rounded transition"
        >
          <Trash2 size={11} />
        </button>
      </div>
    </div>
  );
}