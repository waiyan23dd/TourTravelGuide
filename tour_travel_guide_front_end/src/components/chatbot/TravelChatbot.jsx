import React, { useEffect, useRef, useState } from "react";
import {
  createChatSession,
  getChatHistory,
  sendChatMessage,
} from "../../api/chatbotAPI";
import "./chatboxcss.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";

const STORAGE_KEY = "totrip_chat_session_id";
const SESSIONS_LIST_KEY = "totrip_chat_sessions_list";

const greeting = {
  role: "assistant",
  content:
    "Hello! 👋 Welcome to TOTrip. I'm your AI travel assistant. I can help you explore Tokyo and Okayama, discover hotels, and plan your journey. Where would you like to go?",
};

const getStoredSessions = () => {
  try {
    const raw = localStorage.getItem(SESSIONS_LIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveStoredSessions = (sessions) => {
  try {
    localStorage.setItem(SESSIONS_LIST_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.error("Failed to save session list:", e);
  }
};

const clampWindowPosition = (iconLeft, iconTop, width, height) => {
  const margin = 12;
  const gap = 10;
  const maxW = window.innerWidth - margin * 2;
  const maxH = window.innerHeight - margin * 2;
  const clampedW = Math.min(width, maxW);
  const clampedH = Math.min(height, maxH);

  // Prefer opening to the left and above the icon; flip right/down if near edges
  let left = iconLeft + 62 - clampedW;
  if (left < margin) {
    left = Math.min(iconLeft, window.innerWidth - clampedW - margin);
  }
  left = Math.max(margin, left);

  let top = iconTop - clampedH - gap;
  if (top < margin) {
    top = Math.min(iconTop + 62 + gap, window.innerHeight - clampedH - margin);
  }
  top = Math.max(margin, top);

  return { left, top };
};

const TravelChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [dailyLimitInfo, setDailyLimitInfo] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [messages, setMessages] = useState([greeting]);
  const [sessionsList, setSessionsList] = useState(getStoredSessions);

  // Draggable toggle button coordinates (null = default CSS bottom-right)
  const [btnPos, setBtnPos] = useState(null);
  const [windowPos, setWindowPos] = useState(null);
  const dragRef = useRef({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });


  const messagesEndRef = useRef(null);
  const initializedRef = useRef(false);

  const registerSessionInHistory = (id, title = "New Japan Trip") => {
    setSessionsList((prev) => {
      const existing = prev.find((s) => s.id === id);
      let updated;
      if (existing) {
        updated = prev.map((s) =>
          s.id === id
            ? {
                ...s,
                title: s.title === "New Japan Trip" && title ? title : s.title,
                updatedAt: new Date().toISOString(),
              }
            : s,
        );
      } else {
        updated = [
          {
            id,
            title,
            updatedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      }
      saveStoredSessions(updated);
      return updated;
    });
  };

  const loadSessionById = async (targetId) => {
    setSessionReady(false);
    try {
      const data = await getChatHistory(targetId);
      setSessionId(targetId);
      localStorage.setItem(STORAGE_KEY, targetId);

      const restored = (data.messages || []).map((item) => ({
        role: item.role,
        content: item.content,
      }));

      const firstUserMsg = restored.find((m) => m.role === "user");
      const derivedTitle = firstUserMsg
        ? firstUserMsg.content.slice(0, 38) +
          (firstUserMsg.content.length > 38 ? "..." : "")
        : "New Japan Trip";

      registerSessionInHistory(targetId, derivedTitle);
      setMessages(restored.length ? restored : [greeting]);
      return true;
    } catch (error) {
      return false;
    } finally {
      setSessionReady(true);
    }
  };

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const initializeChat = async () => {
      const savedId = localStorage.getItem(STORAGE_KEY);

      if (savedId) {
        const ok = await loadSessionById(savedId);
        if (ok) return;
        localStorage.removeItem(STORAGE_KEY);
      }

      try {
        const session = await createChatSession();
        localStorage.setItem(STORAGE_KEY, session.id);
        setSessionId(session.id);
        registerSessionInHistory(session.id, "New Japan Trip");
        setMessages([greeting]);
      } catch (error) {
        console.error("Could not create chatbot session:", error);
      } finally {
        setSessionReady(true);
      }
    };

    initializeChat();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading, isOpen]);

  // --- Draggable Toggle Handlers ---
  const handlePointerDown = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;

    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      dragRef.current.moved = true;
    }

    if (dragRef.current.moved) {
      const btnSize = 62;
      const margin = 10;
      const maxX = window.innerWidth - btnSize - margin;
      const maxY = window.innerHeight - btnSize - margin;

      const nextX = Math.min(
        Math.max(margin, dragRef.current.origX + dx),
        maxX,
      );
      const nextY = Math.min(
        Math.max(margin, dragRef.current.origY + dy),
        maxY,
      );

      setBtnPos({ left: nextX, top: nextY });
    }
  };

 const handlePointerUp = (e) => {
  if (!dragRef.current.dragging) return;

  e.currentTarget.releasePointerCapture(e.pointerId);

  const wasDragged = dragRef.current.moved;
  dragRef.current.dragging = false;

  if (!wasDragged) {
    const rect = e.currentTarget.getBoundingClientRect();
    const currentPos = btnPos || {
      left: rect.left,
      top: rect.top,
    };

    if (!btnPos) {
      setBtnPos({
        left: rect.left,
        top: rect.top,
      });
    }

    setWindowPos(
      clampWindowPosition(
        currentPos.left,
        currentPos.top,
        420,
        600
      )
    );

    setIsOpen(true);
  }
};

 

  const startNewChat = async () => {
    if (loading) return;

    setSessionReady(false);
    setShowHistory(false);

    try {
      const session = await createChatSession();
      localStorage.setItem(STORAGE_KEY, session.id);
      setSessionId(session.id);
      registerSessionInHistory(session.id, "New Japan Trip");
      setMessages([greeting]);
    } catch (error) {
      console.error("Could not create a new chat:", error);
    } finally {
      setSessionReady(true);
    }
  };

  const handleSelectSession = async (targetId) => {
    if (loading || targetId === sessionId) {
      setShowHistory(false);
      return;
    }
    const ok = await loadSessionById(targetId);
    if (!ok) {
      // Remove invalid/expired session from local list
      const filtered = sessionsList.filter((s) => s.id !== targetId);
      setSessionsList(filtered);
      saveStoredSessions(filtered);
    }
    setShowHistory(false);
  };

  const handleDeleteSession = (e, targetId) => {
    e.stopPropagation();
    const filtered = sessionsList.filter((s) => s.id !== targetId);
    setSessionsList(filtered);
    saveStoredSessions(filtered);

    if (targetId === sessionId) {
      startNewChat();
    }
  };

  const handleSend = async (text = input) => {
    const userMessage = text.trim();

    if (!userMessage || loading || cooldownSeconds > 0 || !sessionReady || !sessionId) return;

    // Update conversation title in history if this is the first user prompt
    const isFirstUserTurn = !messages.some((m) => m.role === "user");
    if (isFirstUserTurn) {
      const snippet =
        userMessage.slice(0, 38) + (userMessage.length > 38 ? "..." : "");
      registerSessionInHistory(sessionId, snippet);
    } else {
      registerSessionInHistory(sessionId);
    }

    setMessages((previous) => [
      ...previous,
      { role: "user", content: userMessage },
    ]);
    setInput("");
    setLoading(true);

    try {
      const data = await sendChatMessage(userMessage, sessionId);

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: data.reply },
      ]);
    } catch (error) {
      const responseData = error.response?.data || {};
      if (
        error.response?.status === 429 ||
        responseData.code === "DAILY_CHAT_LIMIT_REACHED"
      ) {
        const parsedUntil = responseData.cooldown_until
          ? Math.ceil((new Date(responseData.cooldown_until).getTime() - Date.now()) / 1000)
          : 0;
        const retrySeconds = Math.max(
          0,
          Number(responseData.retry_after_seconds) || parsedUntil || 0,
        );
        setCooldownSeconds(retrySeconds);
        setDailyLimitInfo({
          message: responseData.message || "You've reached your daily chatbot limit.",
          used: responseData.messages_used ?? 20,
          limit: responseData.daily_limit ?? 20,
          cooldownUntil: responseData.cooldown_until || null,
        });
      } else {
        const errorMessage =
          responseData.message ||
          "Sorry, I couldn't connect to the AI assistant. Please try again.";
        setMessages((previous) => [
          ...previous,
          { role: "assistant", content: errorMessage, isError: true },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const suggestions = [
    "What are the best places to visit in Tokyo?",
    "Recommend destinations in Okayama.",
    "Help me plan a 3-day Japan trip.",
    "Find hotels in Tokyo.",
  ];

  const toggleButtonStyle = btnPos
    ? {
        position: "fixed",
        left: `${btnPos.left}px`,
        top: `${btnPos.top}px`,
        right: "auto",
        bottom: "auto",
      }
    : undefined;

 const windowDynamicStyle = isFullScreen
  ? {}
  : {
      width: "420px",
      height: "600px",
      ...(windowPos
        ? {
            left: `${windowPos.left}px`,
            top: `${windowPos.top}px`,
            right: "auto",
            bottom: "auto",
          }
        : {}),
    };

  return (
    <div className={`totrip-chatbot ${isFullScreen ? "fullscreen-mode" : ""}`}>
      {!isOpen && (
        <button
          className="chatbot-toggle"
          style={toggleButtonStyle}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          aria-label="Open TOTrip AI assistant (drag to move)"
          title="Click to chat • Drag to move"
        >
          <img src="/img/tot_logo.png" alt="TOTrip" />
        </button>
      )}

      {isOpen && (
        <div
          className={`chatbot-window ${
            windowPos ? "anchored-to-icon" : ""
          } ${isFullScreen ? "is-fullscreen" : ""}`}
          style={windowDynamicStyle}
        >
          

          <div className="chatbot-header">
            <div className="chatbot-brand">
              <button
                className={`chatbot-icon-btn ${showHistory ? "active" : ""}`}
                onClick={() => setShowHistory((prev) => !prev)}
                title="Chat history"
                aria-label="Toggle chat history"
              >
                ☰
              </button>
              {/* <div className="chatbot-avatar">
                T
              </div> */}
              <div>
                <h3>TOTrip AI</h3>
                <span>Your travel assistant</span>
              </div>
            </div>

            <div className="chatbot-header-actions">
              <button
                className="chatbot-new"
                onClick={startNewChat}
                disabled={!sessionReady || loading || cooldownSeconds > 0}
                title="Start a new conversation"
              >
                + New
              </button>
              <button
                className="chatbot-icon-btn"
                onClick={() => setIsFullScreen((prev) => !prev)}
                title={isFullScreen ? "Exit full screen" : "Full screen"}
                aria-label="Toggle full screen"
              >
                {isFullScreen ? "🗗" : "⛶"}
              </button>
              <button
                className="chatbot-close"
                onClick={() => {
                  setIsOpen(false);
                  setIsFullScreen(false);
                }}
                aria-label="Close chatbot"
                title="Close"
              >
                ×
              </button>
            </div>
          </div>

          <div className="chatbot-body">
            {/* Collapsible Chat History Sidebar */}
            {showHistory && (
              <aside className="chatbot-history-drawer">
                <div className="history-header">
                  <span>Previous Chats</span>
                  <button
                    className="history-close"
                    onClick={() => setShowHistory(false)}
                  >
                    ×
                  </button>
                </div>

                <div className="history-list">
                  {sessionsList.length === 0 ? (
                    <p className="history-empty">No previous chats yet.</p>
                  ) : (
                    sessionsList.map((item) => (
                      <div
                        key={item.id}
                        className={`history-item ${
                          item.id === sessionId ? "active" : ""
                        }`}
                        onClick={() => handleSelectSession(item.id)}
                      >
                        <div className="history-item-info">
                          <span className="history-title">{item.title}</span>
                          <span className="history-date">
                            {new Date(item.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                        <button
                          className="history-delete"
                          onClick={(e) => handleDeleteSession(e, item.id)}
                          title="Remove from history"
                        >
                          🗑
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </aside>
            )}

            <div className="chatbot-main">
              <div className="chatbot-messages">
                <div className="chatbot-welcome">
                  <h4>Explore Japan with AI ✈️</h4>
                  <p>
                    Ask me about destinations, hotels, transportation, and
                    travel itineraries.
                  </p>
                </div>

                {messages.map((msg, index) => (
                  <div
                    key={`${index}-${msg.role}`}
                    className={`chat-message ${
                      msg.role === "user" ? "user-message" : "ai-message"
                    }`}
                  >
                    <div
                      className={
                        msg.isError
                          ? "message-content error-message"
                          : "message-content"
                      }
                    >
                      {msg.role === "assistant" && !msg.isError ? (
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          rehypePlugins={[rehypeSanitize]}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      ) : (
                        msg.content
                      )}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="chat-message ai-message">
                    <div className="message-content typing">
                      TOTrip AI is thinking...
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {messages.length === 1 && (
                <div className="chatbot-suggestions">
                  {suggestions.map((item) => (
                    <button
                      key={item}
                      onClick={() => handleSend(item)}
                      disabled={!sessionReady || loading || cooldownSeconds > 0}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}

              {cooldownSeconds > 0 && (
                <div className="chatbot-cooldown" role="status" aria-live="polite">
                  <strong>Daily message limit reached</strong>
                  <span>{dailyLimitInfo?.message}</span>
                  <div className="chatbot-cooldown-timer">
                    Chat available in <b>{formatCooldown(cooldownSeconds)}</b>
                  </div>
                  {dailyLimitInfo?.used != null && (
                    <small>{dailyLimitInfo.used} / {dailyLimitInfo.limit} messages used today</small>
                  )}
                </div>
              )}

              <div className="chatbot-input-area">
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={cooldownSeconds > 0 ? "Daily limit reached. Please wait..." : "Ask about your Japan trip..."}
                  rows={1}
                  disabled={!sessionReady || loading || cooldownSeconds > 0}
                />

                <button
                  className="chatbot-send"
                  onClick={() => handleSend()}
                  disabled={
                    !input.trim() || !sessionReady || !sessionId || loading || cooldownSeconds > 0
                  }
                  aria-label="Send message"
                >
                  ➤
                </button>
              </div>

              <div className="chatbot-footer">Powered by TOTrip AI</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TravelChatbot;
