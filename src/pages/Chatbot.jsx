import { useState, useEffect, useRef, useCallback } from "react";

// ─── CONFIG ──────────────────────────────────────────────────
const API = "http://localhost:5000/api";
const BOT_NAME = "EstateAI";
const STORAGE_KEY = "estatehub_chat_history";

// ─── HELPERS ─────────────────────────────────────────────────
const fmt = (n) => {
  if (!n) return "—";
  n = Number(n);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)}Cr`;
  if (n >= 100000)   return `₹${(n / 100000).toFixed(1)}L`;
  return `₹${n.toLocaleString("en-IN")}`;
};
const ts = () => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
const uid = () => Date.now() + Math.random().toString(36).slice(2);

// Parse **bold** markdown
function parseBold(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p
  );
}

// ─── TYPING INDICATOR ────────────────────────────────────────
function TypingIndicator() {
  return (
    <div className="cb-msg cb-msg--bot cb-msg--typing">
      <div className="cb-avatar">AI</div>
      <div className="cb-bubble cb-bubble--bot">
        <span className="cb-dot" />
        <span className="cb-dot" />
        <span className="cb-dot" />
      </div>
    </div>
  );
}

// ─── PROPERTY CARD (in chat) ─────────────────────────────────
function PropertyCard({ property, onCompare, comparing, onInsight, onFavorite, isFav }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className={`cb-prop-card ${comparing ? "cb-prop-card--compare" : ""}`}>
      <div className="cb-prop-card__img">
        <span className="cb-prop-card__emoji">🏠</span>
        <div className="cb-prop-card__badges">
          <span className={`cb-purpose-badge cb-purpose-badge--${property.purpose}`}>{property.purpose}</span>
          {property.featured === 1 && <span className="cb-feat-badge">⭐</span>}
        </div>
      </div>
      <div className="cb-prop-card__body">
        <div className="cb-prop-card__title">{property.title}</div>
        <div className="cb-prop-card__loc">📍 {property.location}</div>
        <div className="cb-prop-card__price">{fmt(property.price)}</div>
        <div className="cb-prop-card__meta">
          {property.type && <span className="cb-tag">{property.type}</span>}
          {property.bedrooms > 0 && <span className="cb-tag">🛏 {property.bedrooms} BHK</span>}
          {property.bathrooms > 0 && <span className="cb-tag">🚿 {property.bathrooms}</span>}
        </div>

        {expanded && (
          <div className="cb-prop-card__extra">
            {property.area      && <div className="cb-spec-row">📐 {property.area}</div>}
            {property.year_built && <div className="cb-spec-row">🏗 Built {property.year_built}</div>}
            <div className="cb-spec-row">🔑 ID #{property.id}</div>
          </div>
        )}

        <div className="cb-prop-card__actions">
          <button className="cb-card-btn cb-card-btn--ghost" onClick={() => setExpanded(v => !v)}>
            {expanded ? "Less ↑" : "More ↓"}
          </button>
          <button
            className={`cb-card-btn ${isFav ? "cb-card-btn--fav-active" : "cb-card-btn--fav"}`}
            onClick={() => onFavorite(property)}
            title="Save to favorites"
          >
            {isFav ? "❤️" : "🤍"}
          </button>
          <button
            className={`cb-card-btn ${comparing ? "cb-card-btn--compare-active" : "cb-card-btn--compare"}`}
            onClick={() => onCompare(property)}
            title="Add to compare"
          >
            {comparing ? "✓ Added" : "+ Compare"}
          </button>
          <button className="cb-card-btn cb-card-btn--insight" onClick={() => onInsight(property)}>
            🤖 Insight
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── COMPARE PANEL ───────────────────────────────────────────
function ComparePanel({ properties, onRemove, onClose }) {
  if (!properties.length) return null;
  const fields = [
    ["Price",     p => fmt(p.price)],
    ["Type",      p => p.type || "—"],
    ["Purpose",   p => p.purpose || "—"],
    ["Location",  p => p.location || "—"],
    ["Bedrooms",  p => p.bedrooms > 0 ? `${p.bedrooms} BHK` : "—"],
    ["Bathrooms", p => p.bathrooms || "—"],
    ["Area",      p => p.area || "—"],
  ];
  return (
    <div className="cb-compare-panel">
      <div className="cb-compare-panel__head">
        <span>📊 Comparing {properties.length} Properties</span>
        <button className="cb-compare-close" onClick={onClose}>✕ Clear</button>
      </div>
      <div className="cb-compare-grid" style={{ gridTemplateColumns: `140px repeat(${properties.length}, 1fr)` }}>
        <div className="cb-compare-col cb-compare-col--label">
          <div className="cb-compare-cell cb-compare-cell--head"> </div>
          {fields.map(([label]) => <div key={label} className="cb-compare-cell cb-compare-cell--field">{label}</div>)}
        </div>
        {properties.map(p => (
          <div key={p.id} className="cb-compare-col">
            <div className="cb-compare-cell cb-compare-cell--head">
              <span>🏠 {p.title}</span>
              <button className="cb-compare-remove" onClick={() => onRemove(p.id)}>✕</button>
            </div>
            {fields.map(([label, fn]) => (
              <div key={label} className="cb-compare-cell">{fn(p)}</div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── MESSAGE BUBBLE ──────────────────────────────────────────
function MessageBubble({ msg, onSuggestion, onCompare, compareIds, onInsight, onFavorite, favorites }) {
  const [copied, setCopied] = useState(false);
  const copyText = () => {
    if (msg.text) {
      navigator.clipboard.writeText(msg.text).then(() => {
        setCopied(true); setTimeout(() => setCopied(false), 1500);
      });
    }
  };

  const isUser = msg.role === "user";
  return (
    <div className={`cb-msg ${isUser ? "cb-msg--user" : "cb-msg--bot"}`}>
      {!isUser && <div className="cb-avatar">AI</div>}

      <div className="cb-msg-body">
        {msg.text && (
          <div className={`cb-bubble ${isUser ? "cb-bubble--user" : "cb-bubble--bot"}`}>
            <div className="cb-bubble-text">
              {msg.text.split("\n").map((line, i) => (
                <span key={i}>{parseBold(line)}{i < msg.text.split("\n").length - 1 ? <br/> : null}</span>
              ))}
            </div>
            {!isUser && (
              <button className="cb-copy-btn" onClick={copyText} title="Copy">
                {copied ? "✓" : "⎘"}
              </button>
            )}
          </div>
        )}

        {/* Property grid */}
        {msg.properties?.length > 0 && (
          <div className="cb-prop-grid">
            {msg.properties.map(p => (
              <PropertyCard
                key={p.id}
                property={p}
                comparing={compareIds.includes(p.id)}
                onCompare={onCompare}
                onInsight={onInsight}
                onFavorite={onFavorite}
                isFav={favorites.some(f => f.id === p.id)}
              />
            ))}
          </div>
        )}

        {/* Suggestion chips */}
        {msg.suggestions?.length > 0 && (
          <div className="cb-suggestions">
            {msg.suggestions.map(s => (
              <button key={s} className="cb-chip" onClick={() => onSuggestion(s)}>{s}</button>
            ))}
          </div>
        )}

        <div className="cb-msg-time">{msg.time}</div>
      </div>

      {isUser && <div className="cb-avatar cb-avatar--user">You</div>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MAIN CHATBOT COMPONENT
// ═══════════════════════════════════════════════════════════════
export default function Chatbot() {
  const [messages,     setMessages]     = useState([]);
  const [input,        setInput]        = useState("");
  const [loading,      setLoading]      = useState(false);
  const [open,         setOpen]         = useState(false);       // floating widget open
  const [fullscreen,   setFullscreen]   = useState(false);
  const [compareIds,   setCompareIds]   = useState([]);
  const [compareProps, setCompareProps] = useState([]);
  const [favorites,    setFavorites]    = useState([]);
  const [showFavs,     setShowFavs]     = useState(false);
  const [showCompare,  setShowCompare]  = useState(false);
  const [quickChips,   setQuickChips]   = useState([]);
  const [unread,       setUnread]       = useState(0);
  const [listening,    setListening]    = useState(false);
  const [showScrollBtn,setShowScrollBtn]= useState(false);

  const messagesEndRef = useRef(null);
  const bodyRef        = useRef(null);
  const inputRef       = useRef(null);
  const recognitionRef = useRef(null);

  // ── Load history from localStorage ───────────────────────
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (saved.length) setMessages(saved);
      else addWelcome();
    } catch { addWelcome(); }

    try {
      const savedFavs = JSON.parse(localStorage.getItem("estatehub_favs") || "[]");
      setFavorites(savedFavs);
    } catch {}

    // Fetch quick chips
    fetch(`${API}/chatbot/suggestions`)
      .then(r => r.json())
      .then(d => { if (d.quickChips) setQuickChips(d.quickChips.slice(0, 5)); })
      .catch(() => setQuickChips(["Show flats", "Villas for rent", "Under 50 lakh", "Properties in Ahmedabad"]));
  }, []);

  // ── Persist messages ─────────────────────────────────────
  useEffect(() => {
    if (messages.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-50)));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem("estatehub_favs", JSON.stringify(favorites));
  }, [favorites]);

  // ── Auto scroll ───────────────────────────────────────────
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distFromBottom < 200) scrollToBottom();
    else if (!open) setUnread(u => u + 1);
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    setUnread(0);
  };

  const handleScroll = () => {
    const el = bodyRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(dist > 200);
  };

  function addWelcome() {
    setMessages([{
      id:   uid(),
      role: "bot",
      text: `Welcome to **EstateHub AI** 🏡\n\nI'm your intelligent property assistant. Ask me anything:\n\n• *"Show 2 BHK flats under 50 lakh"*\n• *"Villas for rent in Ahmedabad"*\n• *"Compare property options"*`,
      suggestions: ["Show featured properties", "Flats for rent", "Villas for sale", "Help"],
      time: ts(),
    }]);
  }

  // ── Send message ─────────────────────────────────────────
  const send = useCallback(async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput("");

    const userMsg = { id: uid(), role: "user", text: msg, time: ts() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    const history = messages.slice(-6).map(m => ({ role: m.role === "user" ? "user" : "assistant", text: m.text || "" }));

    try {
      const res  = await fetch(`${API}/chatbot`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ message: msg, history }),
      });
      const data = await res.json();

      const botMsg = {
        id:          uid(),
        role:        "bot",
        text:        data.reply || (data.source === "database" && data.properties?.length ? data.reply : null),
        properties:  data.properties || [],
        suggestions: data.suggestions || [],
        source:      data.source,
        time:        ts(),
      };

      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: uid(), role: "bot",
        text: "⚠️ Connection error. Please check the server and try again.",
        suggestions: ["Try again", "Show all properties"],
        time: ts(),
      }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [input, loading, messages]);

  // ── Voice input ──────────────────────────────────────────
  const toggleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return alert("Voice not supported in this browser.");
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const r = new SR();
    r.lang = "en-IN";
    r.continuous = false;
    r.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
      setListening(false);
    };
    r.onerror  = () => setListening(false);
    r.onend    = () => setListening(false);
    r.start();
    recognitionRef.current = r;
    setListening(true);
  };

  // ── Compare ───────────────────────────────────────────────
  const handleCompare = (property) => {
    setCompareIds(prev => {
      if (prev.includes(property.id)) return prev.filter(id => id !== property.id);
      if (prev.length >= 4) return prev;
      return [...prev, property.id];
    });
    setCompareProps(prev => {
      if (prev.find(p => p.id === property.id)) return prev.filter(p => p.id !== property.id);
      if (prev.length >= 4) return prev;
      return [...prev, property];
    });
    setShowCompare(true);
  };

  // ── AI Insight ────────────────────────────────────────────
  const handleInsight = async (property) => {
    const loadMsg = { id: uid(), role: "bot", text: `🤖 Analyzing **${property.title}**…`, time: ts() };
    setMessages(prev => [...prev, loadMsg]);
    try {
      const res  = await fetch(`${API}/chatbot/insight`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ propertyId: property.id }),
      });
      const data = await res.json();
      setMessages(prev => prev.map(m =>
        m.id === loadMsg.id
          ? { ...m, text: `📊 **AI Insight — ${property.title}**\n\n${data.insight}` }
          : m
      ));
    } catch {
      setMessages(prev => prev.map(m => m.id === loadMsg.id ? { ...m, text: "AI insight unavailable." } : m));
    }
  };

  // ── Favorites ─────────────────────────────────────────────
  const handleFavorite = (property) => {
    setFavorites(prev => {
      if (prev.find(p => p.id === property.id)) return prev.filter(p => p.id !== property.id);
      return [...prev, property];
    });
  };

  // ── Export chat ───────────────────────────────────────────
  const exportChat = () => {
    const text = messages.map(m =>
      `[${m.time}] ${m.role === "user" ? "You" : BOT_NAME}: ${m.text || "(property results)"}`
    ).join("\n");
    const blob = new Blob([text], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "chat-export.txt"; a.click();
  };

  const clearChat = () => {
    localStorage.removeItem(STORAGE_KEY);
    setMessages([]); addWelcome();
  };

  const handleKey = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };

  // ─────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────
  return (
    <>
      <style>{STYLES}</style>

      {/* ── Floating Toggle Button ── */}
      <button
        className={`cb-fab ${open ? "cb-fab--open" : ""}`}
        onClick={() => { setOpen(v => !v); setUnread(0); }}
        title={open ? "Close chat" : "Open AI Assistant"}
      >
        {open ? "✕" : "🏡"}
        {!open && unread > 0 && <span className="cb-fab-badge">{unread}</span>}
      </button>

      {/* ── Chat Window ── */}
      <div className={`cb-window ${open ? "cb-window--open" : ""} ${fullscreen ? "cb-window--fullscreen" : ""}`}>

        {/* HEADER */}
        <div className="cb-header">
          <div className="cb-header-left">
            <div className="cb-header-icon">🏡</div>
            <div>
              <div className="cb-header-name">{BOT_NAME}</div>
              <div className="cb-header-status">
                <span className="cb-status-dot" />
                <span>{loading ? "Thinking…" : "Online · AI Powered"}</span>
              </div>
            </div>
          </div>
          <div className="cb-header-actions">
            <button className={`cb-hbtn ${showFavs ? "active" : ""}`} onClick={() => setShowFavs(v => !v)} title="Favorites">
              ❤️ {favorites.length > 0 && <span className="cb-hbtn-count">{favorites.length}</span>}
            </button>
            <button className={`cb-hbtn ${showCompare ? "active" : ""}`} onClick={() => setShowCompare(v => !v)} title="Compare">
              📊 {compareProps.length > 0 && <span className="cb-hbtn-count">{compareProps.length}</span>}
            </button>
            <button className="cb-hbtn" onClick={exportChat} title="Export">⬇</button>
            <button className="cb-hbtn" onClick={clearChat} title="Clear chat">🗑</button>
            <button className="cb-hbtn" onClick={() => setFullscreen(v => !v)} title="Fullscreen">
              {fullscreen ? "⊡" : "⊞"}
            </button>
          </div>
        </div>

        {/* COMPARE PANEL */}
        {showCompare && compareProps.length > 0 && (
          <ComparePanel
            properties={compareProps}
            onRemove={id => { setCompareIds(p => p.filter(i => i !== id)); setCompareProps(p => p.filter(x => x.id !== id)); }}
            onClose={() => { setCompareIds([]); setCompareProps([]); setShowCompare(false); }}
          />
        )}

        {/* FAVORITES PANEL */}
        {showFavs && (
          <div className="cb-favs-panel">
            <div className="cb-favs-head">
              <span>❤️ Saved Properties ({favorites.length})</span>
              <button className="cb-compare-close" onClick={() => setShowFavs(false)}>✕</button>
            </div>
            {favorites.length === 0
              ? <div className="cb-favs-empty">No saved properties yet. Click 🤍 on any property.</div>
              : <div className="cb-favs-grid">
                  {favorites.map(p => (
                    <div key={p.id} className="cb-fav-row">
                      <span>🏠</span>
                      <div className="cb-fav-info">
                        <div className="cb-fav-title">{p.title}</div>
                        <div className="cb-fav-price">{fmt(p.price)} · {p.location}</div>
                      </div>
                      <button className="cb-fav-remove" onClick={() => handleFavorite(p)}>✕</button>
                    </div>
                  ))}
                </div>
            }
          </div>
        )}

        {/* QUICK CHIPS (only shown when no messages or at top) */}
        {messages.length <= 1 && quickChips.length > 0 && (
          <div className="cb-quick-chips">
            <div className="cb-quick-label">Quick searches</div>
            <div className="cb-quick-row">
              {quickChips.map(c => <button key={c} className="cb-chip cb-chip--quick" onClick={() => send(c)}>{c}</button>)}
            </div>
          </div>
        )}

        {/* MESSAGES */}
        <div className="cb-body" ref={bodyRef} onScroll={handleScroll}>
          {messages.map(msg => (
            <MessageBubble
              key={msg.id}
              msg={msg}
              onSuggestion={send}
              onCompare={handleCompare}
              compareIds={compareIds}
              onInsight={handleInsight}
              onFavorite={handleFavorite}
              favorites={favorites}
            />
          ))}
          {loading && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        {/* SCROLL BUTTON */}
        {showScrollBtn && (
          <button className="cb-scroll-btn" onClick={scrollToBottom}>
            ↓ {unread > 0 ? `${unread} new` : ""}
          </button>
        )}

        {/* INPUT */}
        <div className="cb-footer">
          <div className="cb-input-wrap">
            <textarea
              ref={inputRef}
              className="cb-input"
              placeholder="Ask about properties… (e.g. 3 BHK flat under 50 lakh)"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              rows={1}
              disabled={loading}
            />
            <button
              className={`cb-voice-btn ${listening ? "cb-voice-btn--active" : ""}`}
              onClick={toggleVoice}
              title={listening ? "Stop listening" : "Voice input"}
            >
              {listening ? "🔴" : "🎙"}
            </button>
          </div>
          <button
            className="cb-send-btn"
            onClick={() => send()}
            disabled={!input.trim() || loading}
          >
            {loading ? <span className="cb-send-spinner" /> : "➤"}
          </button>
        </div>

        <div className="cb-footer-note">Powered by Gemini AI · EstateHub</div>
      </div>
    </>
  );
}

// ══════════════════════════════════════════════════════════════
// STYLES
// ══════════════════════════════════════════════════════════════
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=Playfair+Display:ital,wght@0,500;1,500&display=swap');

:root {
  --cb-bg:      #0a0a0a;
  --cb-surf:    #111111;
  --cb-elev:    #1a1a1a;
  --cb-card:    #141414;
  --cb-border:  rgba(255,255,255,0.07);
  --cb-border2: rgba(255,255,255,0.12);
  --cb-acc:     #C9A84C;
  --cb-acc2:    #E8CB7D;
  --cb-acc-bg:  rgba(201,168,76,0.10);
  --cb-acc-bdr: rgba(201,168,76,0.25);
  --cb-blue:    #3B82F6;
  --cb-green:   #22C55E;
  --cb-red:     #EF4444;
  --cb-t1:      #F5F0E8;
  --cb-t2:      #A09880;
  --cb-t3:      #604030;
  --cb-w:       420px;
  --cb-h:       620px;
  --ease:       cubic-bezier(.16,1,.3,1);
  --font:       'DM Sans', sans-serif;
}

/* FAB */
.cb-fab {
  position: fixed; bottom: 28px; right: 28px; z-index: 9998;
  width: 60px; height: 60px; border-radius: 50%;
  background: linear-gradient(135deg, #9E7A30, #C9A84C, #E8CB7D);
  border: none; font-size: 26px; cursor: pointer;
  box-shadow: 0 8px 32px rgba(201,168,76,.4), 0 2px 8px rgba(0,0,0,.6);
  transition: all .25s var(--ease); display: flex; align-items: center; justify-content: center;
  color: #000;
}
.cb-fab:hover { transform: scale(1.10) rotate(-5deg); box-shadow: 0 12px 40px rgba(201,168,76,.55); }
.cb-fab--open { transform: rotate(90deg); background: #1a1a1a; border: 1px solid var(--cb-border2); color: var(--cb-t2); box-shadow: 0 4px 16px rgba(0,0,0,.6); }
.cb-fab--open:hover { transform: rotate(90deg) scale(1.08); }
.cb-fab-badge {
  position: absolute; top: -4px; right: -4px;
  background: var(--cb-red); color: #fff; font-size: 10px; font-weight: 700;
  padding: 1px 5px; border-radius: 99px; font-family: var(--font); min-width: 18px; text-align: center;
}

/* WINDOW */
.cb-window {
  position: fixed; bottom: 102px; right: 28px; z-index: 9997;
  width: var(--cb-w); height: var(--cb-h);
  background: var(--cb-bg);
  border: 1px solid var(--cb-acc-bdr);
  border-radius: 20px; overflow: hidden;
  display: flex; flex-direction: column;
  box-shadow: 0 32px 80px rgba(0,0,0,.7), 0 0 0 1px rgba(201,168,76,.08);
  font-family: var(--font);
  transform: scale(0.85) translateY(30px);
  opacity: 0; pointer-events: none;
  transition: all .3s var(--ease);
  transform-origin: bottom right;
}
.cb-window--open { transform: scale(1) translateY(0); opacity: 1; pointer-events: all; }
.cb-window--fullscreen {
  width: 100vw; height: 100vh; bottom: 0; right: 0;
  border-radius: 0; border: none;
}

/* HEADER */
.cb-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 16px;
  background: linear-gradient(135deg, #0f0f0f, #181510);
  border-bottom: 1px solid var(--cb-acc-bdr);
  flex-shrink: 0;
}
.cb-header-left { display: flex; align-items: center; gap: 10px; }
.cb-header-icon {
  width: 38px; height: 38px; background: var(--cb-acc-bg); border: 1px solid var(--cb-acc-bdr);
  border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 18px;
}
.cb-header-name { font-size: 14px; font-weight: 600; color: var(--cb-t1); letter-spacing: -.01em; }
.cb-header-status { display: flex; align-items: center; gap: 5px; font-size: 10.5px; color: var(--cb-t2); margin-top: 1px; }
.cb-status-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--cb-green); box-shadow: 0 0 5px var(--cb-green); animation: cbPulse 2s infinite; }
@keyframes cbPulse { 0%,100%{opacity:1} 50%{opacity:.5} }
.cb-header-actions { display: flex; gap: 4px; align-items: center; }
.cb-hbtn {
  width: 30px; height: 30px; background: transparent; border: 1px solid var(--cb-border);
  border-radius: 7px; color: var(--cb-t2); cursor: pointer; font-size: 13px;
  display: flex; align-items: center; justify-content: center; gap: 2px;
  transition: all .15s; position: relative; font-family: var(--font);
}
.cb-hbtn:hover, .cb-hbtn.active { background: var(--cb-acc-bg); border-color: var(--cb-acc-bdr); color: var(--cb-acc); }
.cb-hbtn-count { font-size: 9px; font-weight: 700; background: var(--cb-red); color: #fff; border-radius: 99px; padding: 1px 4px; }

/* QUICK CHIPS */
.cb-quick-chips {
  padding: 12px 14px 0;
  border-bottom: 1px solid var(--cb-border);
  background: var(--cb-surf);
  flex-shrink: 0;
}
.cb-quick-label { font-size: 9.5px; color: var(--cb-t3); text-transform: uppercase; letter-spacing: .08em; margin-bottom: 8px; font-weight: 600; }
.cb-quick-row { display: flex; flex-wrap: wrap; gap: 6px; padding-bottom: 12px; }

/* MESSAGES BODY */
.cb-body {
  flex: 1; overflow-y: auto; padding: 16px 14px; display: flex; flex-direction: column; gap: 14px;
  scroll-behavior: smooth;
}
.cb-body::-webkit-scrollbar { width: 3px; }
.cb-body::-webkit-scrollbar-thumb { background: rgba(201,168,76,.2); border-radius: 99px; }

/* MESSAGE ROW */
.cb-msg { display: flex; align-items: flex-end; gap: 8px; animation: cbMsgIn .3s var(--ease); }
.cb-msg--user { flex-direction: row-reverse; }
.cb-msg--typing { align-items: center; }
@keyframes cbMsgIn { from { opacity:0; transform: translateY(10px); } to { opacity:1; transform: translateY(0); } }

.cb-msg-body { display: flex; flex-direction: column; gap: 6px; max-width: calc(100% - 56px); }
.cb-msg--user .cb-msg-body { align-items: flex-end; }

/* AVATAR */
.cb-avatar {
  width: 32px; height: 32px; border-radius: 50%; flex-shrink: 0;
  background: linear-gradient(135deg, #1a1200, #3a2800);
  border: 1px solid var(--cb-acc-bdr);
  display: flex; align-items: center; justify-content: center;
  font-size: 9px; font-weight: 700; color: var(--cb-acc); letter-spacing: .03em;
}
.cb-avatar--user {
  background: linear-gradient(135deg, #0a1a2a, #1a3a5a);
  border-color: rgba(59,130,246,.35); color: var(--cb-blue);
}

/* BUBBLE */
.cb-bubble {
  padding: 10px 13px; border-radius: 14px; font-size: 13px; line-height: 1.65;
  position: relative; max-width: 100%;
}
.cb-bubble--bot {
  background: var(--cb-surf); border: 1px solid var(--cb-border);
  color: var(--cb-t1); border-bottom-left-radius: 4px;
}
.cb-bubble--user {
  background: linear-gradient(135deg, #1a1200, #2a1e00);
  border: 1px solid var(--cb-acc-bdr); color: var(--cb-t1);
  border-bottom-right-radius: 4px;
}
.cb-bubble-text strong { color: var(--cb-acc); font-weight: 600; }
.cb-copy-btn {
  position: absolute; top: 6px; right: 8px;
  background: none; border: none; color: var(--cb-t3); cursor: pointer; font-size: 12px;
  opacity: 0; transition: opacity .15s;
}
.cb-bubble:hover .cb-copy-btn { opacity: 1; }

/* TYPING */
.cb-bubble.cb-bubble--bot.cb-bubble--typing-inner {
  display: flex; align-items: center; gap: 4px; padding: 12px 16px;
}
.cb-dot {
  width: 7px; height: 7px; border-radius: 50%; background: var(--cb-acc);
  display: inline-block; animation: cbBounce 1.2s infinite;
}
.cb-dot:nth-child(1) { animation-delay: 0s; }
.cb-dot:nth-child(2) { animation-delay: .2s; }
.cb-dot:nth-child(3) { animation-delay: .4s; }
@keyframes cbBounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }

.cb-msg--typing .cb-bubble--bot { display: flex; align-items: center; gap: 5px; padding: 10px 16px; }

/* TIME */
.cb-msg-time { font-size: 10px; color: var(--cb-t3); padding: 0 2px; }

/* SUGGESTION CHIPS */
.cb-suggestions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
.cb-chip {
  padding: 5px 12px; border-radius: 99px; font-size: 11.5px; font-weight: 500;
  background: var(--cb-acc-bg); border: 1px solid var(--cb-acc-bdr); color: var(--cb-acc);
  cursor: pointer; font-family: var(--font); transition: all .15s; white-space: nowrap;
}
.cb-chip:hover { background: rgba(201,168,76,.2); transform: translateY(-1px); }
.cb-chip--quick {
  background: var(--cb-elev); border-color: var(--cb-border); color: var(--cb-t2); font-size: 11px;
}
.cb-chip--quick:hover { border-color: var(--cb-acc-bdr); color: var(--cb-acc); background: var(--cb-acc-bg); }

/* PROPERTY GRID */
.cb-prop-grid { display: flex; flex-direction: column; gap: 10px; margin-top: 4px; width: 100%; }

/* PROPERTY CARD */
.cb-prop-card {
  background: var(--cb-card); border: 1px solid var(--cb-border);
  border-radius: 12px; overflow: hidden; transition: all .2s;
}
.cb-prop-card:hover { border-color: var(--cb-acc-bdr); }
.cb-prop-card--compare { border-color: rgba(59,130,246,.4) !important; box-shadow: 0 0 0 2px rgba(59,130,246,.1); }
.cb-prop-card__img {
  height: 70px; background: linear-gradient(135deg, #1a1200, #0f0d08);
  display: flex; align-items: center; justify-content: center;
  position: relative; border-bottom: 1px solid var(--cb-border);
}
.cb-prop-card__emoji { font-size: 28px; }
.cb-prop-card__badges { position: absolute; top: 8px; left: 8px; display: flex; gap: 4px; align-items: center; }
.cb-purpose-badge {
  font-size: 9px; font-weight: 700; padding: 2px 7px; border-radius: 99px;
  text-transform: uppercase; letter-spacing: .06em;
}
.cb-purpose-badge--rent { background: rgba(59,130,246,.15); color: #60a5fa; border: 1px solid rgba(59,130,246,.3); }
.cb-purpose-badge--buy  { background: rgba(34,197,94,.15);  color: #4ade80; border: 1px solid rgba(34,197,94,.3); }
.cb-feat-badge { font-size: 12px; }
.cb-prop-card__body { padding: 11px 12px; display: flex; flex-direction: column; gap: 6px; }
.cb-prop-card__title { font-size: 13px; font-weight: 600; color: var(--cb-t1); letter-spacing: -.01em; }
.cb-prop-card__loc { font-size: 11px; color: var(--cb-t2); }
.cb-prop-card__price { font-size: 16px; font-weight: 700; color: var(--cb-acc); font-variant-numeric: tabular-nums; letter-spacing: -.02em; }
.cb-prop-card__meta { display: flex; flex-wrap: wrap; gap: 4px; }
.cb-tag { font-size: 10.5px; background: var(--cb-elev); border: 1px solid var(--cb-border); border-radius: 4px; padding: 1px 7px; color: var(--cb-t2); }
.cb-prop-card__extra { display: flex; flex-direction: column; gap: 3px; border-top: 1px solid var(--cb-border); padding-top: 6px; margin-top: 2px; }
.cb-spec-row { font-size: 11.5px; color: var(--cb-t2); }
.cb-prop-card__actions { display: flex; gap: 5px; flex-wrap: wrap; border-top: 1px solid var(--cb-border); padding-top: 8px; margin-top: 2px; }
.cb-card-btn {
  padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 500;
  cursor: pointer; font-family: var(--font); border: 1px solid transparent; transition: all .15s;
}
.cb-card-btn--ghost    { background: var(--cb-elev); border-color: var(--cb-border); color: var(--cb-t2); }
.cb-card-btn--ghost:hover { color: var(--cb-t1); border-color: var(--cb-border2); }
.cb-card-btn--fav      { background: transparent; border-color: var(--cb-border); color: var(--cb-t2); }
.cb-card-btn--fav:hover { background: rgba(239,68,68,.1); border-color: rgba(239,68,68,.3); color: #f87171; }
.cb-card-btn--fav-active { background: rgba(239,68,68,.12); border-color: rgba(239,68,68,.35); color: #f87171; }
.cb-card-btn--compare  { background: transparent; border-color: rgba(59,130,246,.3); color: #60a5fa; }
.cb-card-btn--compare:hover { background: rgba(59,130,246,.1); }
.cb-card-btn--compare-active { background: rgba(59,130,246,.15); border-color: rgba(59,130,246,.5); color: #93c5fd; }
.cb-card-btn--insight  { background: var(--cb-acc-bg); border-color: var(--cb-acc-bdr); color: var(--cb-acc); margin-left: auto; }
.cb-card-btn--insight:hover { background: rgba(201,168,76,.2); }

/* COMPARE PANEL */
.cb-compare-panel {
  border-bottom: 1px solid var(--cb-acc-bdr); background: var(--cb-surf);
  overflow-x: auto; flex-shrink: 0; max-height: 240px;
}
.cb-compare-panel__head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 14px; font-size: 12px; font-weight: 600; color: var(--cb-acc);
  border-bottom: 1px solid var(--cb-border);
}
.cb-compare-close { background: none; border: 1px solid var(--cb-border); border-radius: 5px; color: var(--cb-t2); font-size: 11px; padding: 3px 8px; cursor: pointer; font-family: var(--font); }
.cb-compare-close:hover { border-color: var(--cb-red); color: var(--cb-red); }
.cb-compare-grid { display: grid; padding: 10px 14px; gap: 1px; background: var(--cb-border); border-radius: 0; overflow-x: auto; }
.cb-compare-col { display: flex; flex-direction: column; gap: 1px; background: var(--cb-surf); }
.cb-compare-col--label .cb-compare-cell { background: var(--cb-card); color: var(--cb-t2); }
.cb-compare-cell {
  padding: 8px 10px; font-size: 11.5px; color: var(--cb-t1); background: var(--cb-surf);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.cb-compare-cell--head {
  font-weight: 600; color: var(--cb-acc); background: var(--cb-card);
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
}
.cb-compare-cell--field { color: var(--cb-t2); font-size: 11px; font-weight: 500; text-transform: uppercase; letter-spacing: .06em; background: var(--cb-card); }
.cb-compare-remove { background: none; border: none; color: var(--cb-t3); cursor: pointer; font-size: 10px; padding: 0; }
.cb-compare-remove:hover { color: var(--cb-red); }

/* FAVORITES PANEL */
.cb-favs-panel {
  border-bottom: 1px solid var(--cb-border); background: var(--cb-surf);
  max-height: 220px; overflow-y: auto; flex-shrink: 0;
}
.cb-favs-head { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; font-size: 12px; font-weight: 600; color: var(--cb-acc); border-bottom: 1px solid var(--cb-border); }
.cb-favs-empty { padding: 16px 14px; font-size: 12px; color: var(--cb-t2); text-align: center; }
.cb-favs-grid { display: flex; flex-direction: column; }
.cb-fav-row { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 1px solid var(--cb-border); font-size: 13px; }
.cb-fav-info { flex: 1; min-width: 0; }
.cb-fav-title { font-weight: 500; color: var(--cb-t1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 13px; }
.cb-fav-price { font-size: 11px; color: var(--cb-t2); margin-top: 2px; }
.cb-fav-remove { background: none; border: none; color: var(--cb-t3); cursor: pointer; font-size: 14px; padding: 0; }
.cb-fav-remove:hover { color: var(--cb-red); }

/* SCROLL BUTTON */
.cb-scroll-btn {
  position: absolute; bottom: 76px; right: 14px;
  background: var(--cb-acc); color: #000; border: none; border-radius: 99px;
  padding: 5px 12px; font-size: 11px; font-weight: 700; cursor: pointer;
  font-family: var(--font); box-shadow: 0 4px 12px rgba(201,168,76,.4);
  transition: all .15s; z-index: 5;
}
.cb-scroll-btn:hover { background: var(--cb-acc2); transform: translateY(-1px); }

/* FOOTER */
.cb-footer {
  display: flex; gap: 8px; align-items: flex-end; padding: 10px 12px 8px;
  background: var(--cb-surf); border-top: 1px solid var(--cb-acc-bdr); flex-shrink: 0;
}
.cb-input-wrap {
  flex: 1; display: flex; align-items: flex-end;
  background: var(--cb-elev); border: 1px solid var(--cb-border);
  border-radius: 12px; padding: 8px 10px; gap: 6px;
  transition: border-color .15s;
}
.cb-input-wrap:focus-within { border-color: var(--cb-acc-bdr); }
.cb-input {
  flex: 1; background: none; border: none; outline: none;
  color: var(--cb-t1); font-family: var(--font); font-size: 12.5px;
  resize: none; max-height: 80px; line-height: 1.5;
}
.cb-input::placeholder { color: rgba(160,152,128,.45); }
.cb-input:disabled { opacity: .5; }
.cb-voice-btn {
  background: none; border: none; cursor: pointer; font-size: 16px;
  padding: 0; line-height: 1; transition: all .15s; color: var(--cb-t2);
  flex-shrink: 0;
}
.cb-voice-btn:hover { transform: scale(1.15); color: var(--cb-acc); }
.cb-voice-btn--active { color: var(--cb-red); animation: cbVoicePulse .8s infinite; }
@keyframes cbVoicePulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.15)} }
.cb-send-btn {
  width: 42px; height: 42px; border-radius: 12px;
  background: linear-gradient(135deg, #9E7A30, #C9A84C);
  border: none; cursor: pointer; font-size: 16px; color: #000;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; transition: all .15s;
  box-shadow: 0 4px 12px rgba(201,168,76,.3);
}
.cb-send-btn:hover:not(:disabled) { background: linear-gradient(135deg, #C9A84C, #E8CB7D); transform: scale(1.05); }
.cb-send-btn:disabled { opacity: .4; cursor: not-allowed; transform: none; }
.cb-send-spinner {
  width: 16px; height: 16px; border: 2px solid rgba(0,0,0,.25);
  border-top-color: #000; border-radius: 50%;
  animation: cbSpin .6s linear infinite;
}
@keyframes cbSpin { to { transform: rotate(360deg); } }

.cb-footer-note {
  text-align: center; font-size: 9.5px; color: rgba(96,64,48,.7);
  padding: 4px 0 6px; letter-spacing: .06em; text-transform: uppercase; flex-shrink: 0;
  background: var(--cb-surf);
}

/* RESPONSIVE */
@media (max-width: 480px) {
  :root { --cb-w: 100vw; --cb-h: 100dvh; }
  .cb-window--open { bottom: 0; right: 0; border-radius: 0; }
  .cb-fab { bottom: 18px; right: 18px; width: 54px; height: 54px; font-size: 22px; }
}
`;