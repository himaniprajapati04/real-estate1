import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { io } from "socket.io-client";

// ─── CONFIG ──────────────────────────────────────────────────
const SERVER = "http://localhost:5000";
const API    = `${SERVER}/api/chat`;

// ─── ROLE HELPER ─────────────────────────────────────────────
// "agent-side" roles see BUYER info as partner & can't initiate chats
// "buyer-side" roles initiate chats with agents
const AGENT_ROLES = new Set(["agent", "admin", "seller", "Admin", "Agent", "Seller"]);
const isAgentRole = (role) => AGENT_ROLES.has(role);

// ─── HELPERS ─────────────────────────────────────────────────
const tsFmt = (d) => {
  const date = d ? new Date(d) : new Date();
  return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};
const dateLabel = (d) => {
  if (!d) return "";
  const date  = new Date(d);
  const today = new Date();
  const diff  = Math.floor((today - date) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};
const getInitials = (name = "") =>
  name.trim().split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase() || "?";

// ─── SINGLETON SOCKET ──────────────────────────────────────────
let _socket = null;
function getSocket() {
  if (!_socket) _socket = io(SERVER, { transports: ["websocket"] });
  return _socket;
}

// ═══════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════
function Avatar({ name, size = 36, online = false }) {
  const colors = ["#C9A84C","#3B82F6","#22C55E","#A855F7","#06B6D4","#EF4444","#F59E0B"];
  const color  = colors[(name?.charCodeAt(0) || 0) % colors.length];
  return (
    <div className="rtc-avatar-wrap" style={{ width: size, height: size, flexShrink: 0 }}>
      <div className="rtc-avatar"
        style={{ width: size, height: size, background: `${color}22`,
          border: `1.5px solid ${color}55`, fontSize: size * 0.36, color }}>
        {getInitials(name)}
      </div>
      {online && <span className="rtc-online-dot" />}
    </div>
  );
}

function TypingBubble({ name }) {
  return (
    <div className="rtc-msg rtc-msg--them">
      <Avatar name={name} size={28} />
      <div className="rtc-typing">
        <span className="rtc-tdot"/><span className="rtc-tdot"/><span className="rtc-tdot"/>
      </div>
    </div>
  );
}

// ─── Single message bubble group ─────────────────────────────
function MsgGroup({ messages, isMe, senderName, online }) {
  return (
    <div className={`rtc-group ${isMe ? "rtc-group--me" : "rtc-group--them"}`}>
      {!isMe && <Avatar name={senderName} size={28} online={online} />}
      <div className="rtc-group-body">
        {!isMe && <div className="rtc-group-name">{senderName}</div>}
        {messages.map((m, i) => (
          <div key={m.id || i}
            className={`rtc-bubble ${isMe ? "rtc-bubble--me" : "rtc-bubble--them"} ${i === messages.length - 1 ? "rtc-bubble--last" : ""}`}>
            <span className="rtc-bubble-text">{m.message}</span>
            <span className="rtc-bubble-meta">
              {tsFmt(m.created_at)}
              {isMe && i === messages.length - 1 && (
                <span style={{ marginLeft: 3 }}>{m.is_read ? "✓✓" : "✓"}</span>
              )}
            </span>
          </div>
        ))}
      </div>
      {isMe && <Avatar name={senderName} size={28} />}
    </div>
  );
}

// ─── Conversation row in sidebar ─────────────────────────────
function ConvRow({ room, currentUser, isActive, onlineIds, onClick }) {
  // Determine the "other" person based on current user's role
  const amAgent  = isAgentRole(currentUser.role);
  const other    = amAgent
    ? { name: room.user_name  || "Buyer",  id: room.user_id  }   // agent sees buyer
    : { name: room.agent_name || "Agent",  id: room.agent_id };   // buyer sees agent

  const unread   = room.unread_count || 0;
  const lastMsg  = room.last_message
    ? room.last_message.length > 38 ? room.last_message.slice(0, 38) + "…" : room.last_message
    : "No messages yet";
  const isOnline = onlineIds.includes(String(other.id));

  return (
    <div className={`rtc-conv ${isActive ? "rtc-conv--active" : ""}`} onClick={onClick}>
      <Avatar name={other.name} size={42} online={isOnline} />
      <div className="rtc-conv-body">
        <div className="rtc-conv-head">
          <span className="rtc-conv-name">{other.name}</span>
          {room.last_message_time && (
            <span className="rtc-conv-time">{dateLabel(room.last_message_time)}</span>
          )}
        </div>
        <div className="rtc-conv-preview">
          <span className="rtc-conv-last">{lastMsg}</span>
          {unread > 0 && <span className="rtc-unread">{unread}</span>}
        </div>
        {room.property_title && (
          <div className="rtc-conv-prop">🏠 {room.property_title}</div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════
export default function RealTimeChat() {
  // ── Auth ─────────────────────────────────────────────────────
  const currentUser = useMemo(() => {
    try { return JSON.parse(localStorage.getItem("user")) || null; }
    catch { return null; }
  }, []);

  const amAgent = currentUser ? isAgentRole(currentUser.role) : false;

  // ── State ─────────────────────────────────────────────────────
  const [open,         setOpen]         = useState(false);
  const [rooms,        setRooms]        = useState([]);
  const [activeRoom,   setActiveRoom]   = useState(null);
  const [messages,     setMessages]     = useState([]);
  const [input,        setInput]        = useState("");
  const [onlineIds,    setOnlineIds]    = useState([]);
  const [typingNames,  setTypingNames]  = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMsgs,  setLoadingMsgs]  = useState(false);
  const [totalUnread,  setTotalUnread]  = useState(0);
  const [searchQ,      setSearchQ]      = useState("");
  const [newChatOpen,  setNewChatOpen]  = useState(false);
  // for buyer: list of agents to pick; for agent: list of buyers to pick
  const [pickList,     setPickList]     = useState([]);

  const endRef      = useRef(null);
  const typingTimer = useRef(null);
  const socket      = useRef(null);

  // ── Socket setup ──────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser) return;
    socket.current = getSocket();
    socket.current.emit("user:online", currentUser.id);

    socket.current.on("online:users",  setOnlineIds);
    socket.current.on("message:new",   handleNewMsg);
    socket.current.on("typing:start",  ({ name }) => setTypingNames(p => [...new Set([...p, name])]));
    socket.current.on("typing:stop",   ({ name }) => setTypingNames(p => p.filter(n => n !== name)));
    socket.current.on("messages:read", ({ roomId }) => {
      if (activeRoom?.id === roomId)
        setMessages(prev => prev.map(m => ({ ...m, is_read: 1 })));
    });
    socket.current.on("unread:update", fetchUnread);

    return () => {
      socket.current?.off("online:users");
      socket.current?.off("message:new");
      socket.current?.off("typing:start");
      socket.current?.off("typing:stop");
      socket.current?.off("messages:read");
      socket.current?.off("unread:update");
    };
  }, [currentUser, activeRoom]);

  // ── Fetch rooms ───────────────────────────────────────────────
  const fetchRooms = useCallback(async () => {
    if (!currentUser) return;
    setLoadingRooms(true);
    try {
      const res  = await fetch(`${API}/rooms/${currentUser.id}`);
      const data = await res.json();
      setRooms(Array.isArray(data) ? data : []);
    } catch {}
    setLoadingRooms(false);
  }, [currentUser]);

  const fetchUnread = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res  = await fetch(`${API}/unread/${currentUser.id}`);
      const data = await res.json();
      setTotalUnread(data.unread || 0);
    } catch {}
  }, [currentUser]);

  useEffect(() => { fetchRooms(); fetchUnread(); }, [fetchRooms, fetchUnread]);

  // ── Fetch pick list for "New Chat" ────────────────────────────
  useEffect(() => {
    if (!currentUser) return;
    if (amAgent) {
      // Agent/admin/seller sees list of buyers/users
      fetch(`${SERVER}/api/admin/users`)
        .then(r => r.json())
        .then(data => {
          // Filter out agents/admins, show only buyers/sellers
          const buyers = Array.isArray(data)
            ? data.filter(u => !isAgentRole(u.role || u.client_role) && u.id !== currentUser.id)
            : [];
          setPickList(buyers);
        })
        .catch(() => setPickList([]));
    } else {
      // Buyer sees list of agents
      fetch(`${SERVER}/api/admin/agents`)
        .then(r => r.json())
        .then(data => setPickList(Array.isArray(data) ? data : []))
        .catch(() => setPickList([]));
    }
  }, [currentUser, amAgent]);

  // ── Open a room ───────────────────────────────────────────────
  const openRoom = useCallback(async (room) => {
    setActiveRoom(room);
    setLoadingMsgs(true);
    setMessages([]);
    socket.current?.emit("room:join", room.id);

    try {
      const res  = await fetch(`${API}/messages/${room.id}?limit=60`);
      const data = await res.json();
      setMessages(Array.isArray(data) ? data : []);
      socket.current?.emit("messages:read", { roomId: room.id, userId: currentUser.id });
      setRooms(prev => prev.map(r => r.id === room.id ? { ...r, unread_count: 0 } : r));
    } catch {}
    setLoadingMsgs(false);
  }, [currentUser]);

  // ── Incoming message ──────────────────────────────────────────
  const handleNewMsg = useCallback((msg) => {
    setMessages(prev => {
      if (prev.find(m => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
    setRooms(prev =>
      prev.map(r => r.id === msg.room_id
        ? { ...r, last_message: msg.message, last_message_time: msg.created_at,
            unread_count: activeRoom?.id === msg.room_id ? 0 : (r.unread_count || 0) + 1 }
        : r
      ).sort((a, b) => new Date(b.last_message_time) - new Date(a.last_message_time))
    );
  }, [activeRoom]);

  // ── Auto scroll ───────────────────────────────────────────────
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingNames]);

  // ── Send ──────────────────────────────────────────────────────
  const send = useCallback(() => {
    if (!input.trim() || !activeRoom || !currentUser) return;
    socket.current?.emit("message:send", {
      roomId:   activeRoom.id,
      senderId: currentUser.id,
      message:  input.trim(),
    });
    setInput("");
    socket.current?.emit("typing:stop", { roomId: activeRoom.id, userId: currentUser.id, name: currentUser.name });
    clearTimeout(typingTimer.current);
  }, [input, activeRoom, currentUser]);

  const handleInput = (e) => {
    setInput(e.target.value);
    if (!activeRoom) return;
    socket.current?.emit("typing:start", { roomId: activeRoom.id, userId: currentUser.id, name: currentUser.name });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socket.current?.emit("typing:stop", { roomId: activeRoom.id, userId: currentUser.id, name: currentUser.name });
    }, 1500);
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  // ── Create room ───────────────────────────────────────────────
  // KEY FIX: swap userId/agentId based on who is logged in
  const startChat = async (otherId) => {
    if (!currentUser) return;
    // The room always needs: user_id = buyer, agent_id = agent/admin/seller
    const body = amAgent
      ? { userId: otherId,        agentId: currentUser.id }   // agent initiates → other is buyer
      : { userId: currentUser.id, agentId: otherId       };   // buyer initiates → other is agent

    try {
      const res  = await fetch(`${API}/room`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(body),
      });
      const data = await res.json();
      if (data.room) {
        await fetchRooms();
        openRoom(data.room);
        setNewChatOpen(false);
      }
    } catch (e) { console.error("Create room error", e); }
  };

  // ── Partner info for active room ──────────────────────────────
  const partner = useMemo(() => {
    if (!activeRoom || !currentUser) return null;
    // agent sees buyer; buyer sees agent
    return amAgent
      ? { name: activeRoom.user_name  || "Buyer", id: activeRoom.user_id  }
      : { name: activeRoom.agent_name || "Agent", id: activeRoom.agent_id };
  }, [activeRoom, currentUser, amAgent]);

  // ── Group consecutive messages from same sender ───────────────
  const grouped = useMemo(() => {
    const groups = [];
    let cur = null;
    for (const m of messages) {
      if (cur && cur[0].sender_id === m.sender_id) cur.push(m);
      else { if (cur) groups.push(cur); cur = [m]; }
    }
    if (cur) groups.push(cur);
    return groups;
  }, [messages]);

  // ── Messages with date separators ─────────────────────────────
  const withDates = useMemo(() => {
    const out = [];
    let lastDate = null;
    for (const grp of grouped) {
      const d = dateLabel(grp[0].created_at);
      if (d && d !== lastDate) { out.push({ type: "date", label: d }); lastDate = d; }
      out.push({ type: "group", grp });
    }
    return out;
  }, [grouped]);

  // ── Filtered rooms ────────────────────────────────────────────
  const filteredRooms = useMemo(() => {
    if (!searchQ) return rooms;
    const q = searchQ.toLowerCase();
    return rooms.filter(r =>
      r.agent_name?.toLowerCase().includes(q) ||
      r.user_name?.toLowerCase().includes(q)  ||
      r.property_title?.toLowerCase().includes(q)
    );
  }, [rooms, searchQ]);

  if (!currentUser) return null;

  // ─────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────
  return (
    <>
      <style>{STYLES}</style>

      {/* FAB */}
      <button className={`rtc-fab ${open ? "rtc-fab--open" : ""}`}
        onClick={() => { setOpen(v => !v); if (!open) setTotalUnread(0); }}>
        {open ? "✕" : "💬"}
        {!open && totalUnread > 0 && (
          <span className="rtc-fab-badge">{totalUnread > 99 ? "99+" : totalUnread}</span>
        )}
      </button>

      {/* WINDOW */}
      <div className={`rtc-window ${open ? "rtc-window--open" : ""}`}>

        {/* SIDEBAR */}
        <aside className="rtc-sidebar">
          <div className="rtc-sidebar-head">
            <span className="rtc-sidebar-title">
              Messages
              {totalUnread > 0 && <span className="rtc-sidebar-badge">{totalUnread}</span>}
            </span>
            <button className="rtc-new-btn" onClick={() => setNewChatOpen(true)} title="New chat">＋</button>
          </div>

          <div className="rtc-sidebar-search">
            <span>🔍</span>
            <input className="rtc-search" placeholder="Search…" value={searchQ}
              onChange={e => setSearchQ(e.target.value)} />
          </div>

          {/* Role label */}
          <div className="rtc-role-label">
            {amAgent ? "👤 Showing: Client conversations" : "🏡 Showing: Agent conversations"}
          </div>

          <div className="rtc-conv-list">
            {loadingRooms
              ? <div className="rtc-center"><div className="rtc-spinner" /></div>
              : filteredRooms.length === 0
                ? <div className="rtc-center">
                    <div style={{ fontSize: 28, opacity: .3 }}>💬</div>
                    <p>No conversations yet</p>
                    <button className="rtc-start-btn" onClick={() => setNewChatOpen(true)}>
                      {amAgent ? "Start client chat" : "Contact an agent"}
                    </button>
                  </div>
                : filteredRooms.map(room => (
                    <ConvRow
                      key={room.id}
                      room={room}
                      currentUser={currentUser}
                      isActive={activeRoom?.id === room.id}
                      onlineIds={onlineIds}
                      onClick={() => openRoom(room)}
                    />
                  ))
            }
          </div>
        </aside>

        {/* MAIN CHAT */}
        <main className="rtc-main">
          {!activeRoom ? (
            <div className="rtc-empty">
              <div style={{ fontSize: 44, opacity: .2 }}>💬</div>
              <h3>Your Messages</h3>
              <p>
                {amAgent
                  ? "Select a client conversation or start a new one."
                  : "Select a conversation or contact an agent."}
              </p>
              <button className="rtc-start-btn" onClick={() => setNewChatOpen(true)}>
                {amAgent ? "Message a Client" : "Contact an Agent"}
              </button>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="rtc-chat-head">
                <button className="rtc-back-btn" onClick={() => setActiveRoom(null)}>←</button>
                <Avatar name={partner?.name} size={38}
                  online={onlineIds.includes(String(partner?.id))} />
                <div className="rtc-chat-head-info">
                  <div className="rtc-chat-head-name">{partner?.name}</div>
                  <div className="rtc-chat-head-status">
                    {onlineIds.includes(String(partner?.id))
                      ? <><span className="rtc-green-dot" /> Online</>
                      : "Offline"}
                    {activeRoom.property_title && ` · 🏠 ${activeRoom.property_title}`}
                    <span className="rtc-role-tag">
                      {amAgent ? " · Client" : " · Agent"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="rtc-messages">
                {loadingMsgs
                  ? <div className="rtc-center"><div className="rtc-spinner" /></div>
                  : withDates.map((item, i) =>
                      item.type === "date"
                        ? <div key={`d${i}`} className="rtc-date-sep"><span>{item.label}</span></div>
                        : <MsgGroup
                            key={item.grp[0].id}
                            messages={item.grp}
                            isMe={item.grp[0].sender_id === currentUser.id}
                            senderName={
                              item.grp[0].sender_id === currentUser.id
                                ? currentUser.name
                                : partner?.name
                            }
                            online={onlineIds.includes(String(item.grp[0].sender_id))}
                          />
                    )
                }
                {typingNames.length > 0 && <TypingBubble name={partner?.name} />}
                <div ref={endRef} />
              </div>

              {/* Input */}
              <div className="rtc-input-area">
                <textarea
                  className="rtc-input"
                  placeholder={`Message ${partner?.name || ""}…`}
                  value={input}
                  onChange={handleInput}
                  onKeyDown={handleKey}
                  rows={1}
                />
                <button className="rtc-send" onClick={send} disabled={!input.trim()}>➤</button>
              </div>
            </>
          )}
        </main>
      </div>

      {/* NEW CHAT MODAL */}
      {newChatOpen && (
        <div className="rtc-overlay" onClick={() => setNewChatOpen(false)}>
          <div className="rtc-modal" onClick={e => e.stopPropagation()}>
            <div className="rtc-modal-head">
              <h3>{amAgent ? "Message a Client" : "Contact an Agent"}</h3>
              <button className="rtc-modal-close" onClick={() => setNewChatOpen(false)}>✕</button>
            </div>
            <p className="rtc-modal-sub">
              {amAgent ? "Select a client/buyer to start a conversation" : "Select an agent to start chatting"}
            </p>
            <div className="rtc-pick-list">
              {pickList.length === 0
                ? <div className="rtc-center">{amAgent ? "No clients found" : "No agents available"}</div>
                : pickList.map(person => (
                    <div key={person.id} className="rtc-pick-row"
                      onClick={() => startChat(person.id)}>
                      <Avatar name={person.name || person.client_name} size={40}
                        online={onlineIds.includes(String(person.id))} />
                      <div className="rtc-pick-info">
                        <div className="rtc-pick-name">{person.name || person.client_name}</div>
                        <div className="rtc-pick-role">
                          {onlineIds.includes(String(person.id)) ? "🟢 Online" : "⚫ Offline"}
                          {" · "}
                          {amAgent ? (person.role || "client") : "Agent"}
                        </div>
                      </div>
                      <span className="rtc-pick-arrow">→</span>
                    </div>
                  ))
              }
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&display=swap');
:root{
  --rtc-bg:#0a0a0a; --rtc-surf:#111; --rtc-elev:#1a1a1a; --rtc-card:#141414;
  --rtc-b0:rgba(255,255,255,.06); --rtc-b1:rgba(255,255,255,.10);
  --rtc-acc:#C9A84C; --rtc-acc2:#E8CB7D; --rtc-acc-bg:rgba(201,168,76,.08); --rtc-acc-bdr:rgba(201,168,76,.22);
  --rtc-green:#22C55E; --rtc-red:#EF4444; --rtc-blue:#3B82F6;
  --rtc-t1:#F5F0E8; --rtc-t2:#A09880; --rtc-t3:#554433;
  --rtc-w:780px; --rtc-h:560px;
  --rtc-ease:cubic-bezier(.16,1,.3,1);
  --rtc-font:'DM Sans',sans-serif;
}

/* FAB */
.rtc-fab{
  position:fixed;bottom:104px;right:28px;z-index:9989;
  width:56px;height:56px;border-radius:50%;
  background:linear-gradient(135deg,#1a1200,#2a1e00);
  border:1px solid var(--rtc-acc-bdr);
  font-size:22px;cursor:pointer;color:var(--rtc-acc);
  box-shadow:0 6px 24px rgba(0,0,0,.6),0 0 0 1px var(--rtc-acc-bdr);
  transition:all .25s var(--rtc-ease);
  display:flex;align-items:center;justify-content:center;
  font-family:var(--rtc-font);
}
.rtc-fab:hover{transform:scale(1.08);box-shadow:0 10px 32px rgba(201,168,76,.25);border-color:var(--rtc-acc);}
.rtc-fab--open{background:#1a1a1a;color:var(--rtc-t2);border-color:var(--rtc-b1);}
.rtc-fab-badge{
  position:absolute;top:-3px;right:-3px;
  background:var(--rtc-red);color:#fff;
  font-size:9px;font-weight:700;font-family:var(--rtc-font);
  padding:1px 5px;border-radius:99px;min-width:17px;text-align:center;
}

/* WINDOW */
.rtc-window{
  position:fixed;bottom:174px;right:28px;z-index:9988;
  width:var(--rtc-w);height:var(--rtc-h);
  background:var(--rtc-bg);border:1px solid var(--rtc-acc-bdr);
  border-radius:18px;overflow:hidden;display:flex;
  box-shadow:0 32px 80px rgba(0,0,0,.75);
  font-family:var(--rtc-font);
  transform:scale(.88) translateY(24px);opacity:0;pointer-events:none;
  transition:all .3s var(--rtc-ease);transform-origin:bottom right;
}
.rtc-window--open{transform:scale(1) translateY(0);opacity:1;pointer-events:all;}

/* SIDEBAR */
.rtc-sidebar{
  width:270px;min-width:270px;background:var(--rtc-surf);
  border-right:1px solid var(--rtc-b0);display:flex;flex-direction:column;overflow:hidden;
}
.rtc-sidebar-head{
  display:flex;align-items:center;justify-content:space-between;
  padding:14px 14px 10px;border-bottom:1px solid var(--rtc-b0);
}
.rtc-sidebar-title{
  font-size:15px;font-weight:600;color:var(--rtc-t1);
  letter-spacing:-.02em;display:flex;align-items:center;gap:8px;
}
.rtc-sidebar-badge{background:var(--rtc-red);color:#fff;font-size:10px;font-weight:700;padding:1px 6px;border-radius:99px;}
.rtc-new-btn{
  width:28px;height:28px;border-radius:8px;
  background:var(--rtc-acc-bg);border:1px solid var(--rtc-acc-bdr);
  color:var(--rtc-acc);font-size:18px;cursor:pointer;
  display:flex;align-items:center;justify-content:center;transition:all .15s;
  line-height:1;font-family:var(--rtc-font);
}
.rtc-new-btn:hover{background:rgba(201,168,76,.18);}

/* role label */
.rtc-role-label{
  font-size:10px;color:var(--rtc-t3);letter-spacing:.06em;
  padding:6px 14px 4px;border-bottom:1px solid var(--rtc-b0);
  text-transform:uppercase;font-weight:600;
}

/* SEARCH */
.rtc-sidebar-search{
  display:flex;align-items:center;gap:7px;
  margin:8px 12px;padding:7px 10px;
  background:var(--rtc-elev);border:1px solid var(--rtc-b0);border-radius:8px;
  flex-shrink:0;
}
.rtc-sidebar-search:focus-within{border-color:var(--rtc-acc-bdr);}
.rtc-search{background:none;border:none;outline:none;color:var(--rtc-t1);font-family:var(--rtc-font);font-size:12px;width:100%;}
.rtc-search::placeholder{color:var(--rtc-t3);}

/* CONV LIST */
.rtc-conv-list{flex:1;overflow-y:auto;}
.rtc-conv-list::-webkit-scrollbar{width:3px;}
.rtc-conv-list::-webkit-scrollbar-thumb{background:rgba(201,168,76,.15);border-radius:99px;}

.rtc-conv{
  display:flex;align-items:center;gap:10px;padding:11px 13px;
  cursor:pointer;border-bottom:1px solid var(--rtc-b0);transition:background .12s;
}
.rtc-conv:hover{background:rgba(255,255,255,.03);}
.rtc-conv--active{background:var(--rtc-acc-bg)!important;border-left:2px solid var(--rtc-acc);}

.rtc-conv-body{flex:1;min-width:0;}
.rtc-conv-head{display:flex;align-items:center;justify-content:space-between;gap:6px;}
.rtc-conv-name{font-size:13px;font-weight:600;color:var(--rtc-t1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.rtc-conv-time{font-size:10px;color:var(--rtc-t3);flex-shrink:0;}
.rtc-conv-preview{display:flex;align-items:center;justify-content:space-between;gap:4px;margin-top:3px;}
.rtc-conv-last{font-size:11.5px;color:var(--rtc-t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;}
.rtc-unread{background:var(--rtc-acc);color:#000;font-size:9px;font-weight:700;padding:1px 6px;border-radius:99px;flex-shrink:0;}
.rtc-conv-prop{font-size:10px;color:var(--rtc-t3);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}

/* MAIN */
.rtc-main{
  flex:1;display:flex;flex-direction:column;background:var(--rtc-bg);overflow:hidden;
  background-image:radial-gradient(rgba(201,168,76,.025) 1px,transparent 1px);
  background-size:28px 28px;
}

/* EMPTY */
.rtc-empty{
  flex:1;display:flex;flex-direction:column;
  align-items:center;justify-content:center;
  gap:10px;color:var(--rtc-t2);text-align:center;padding:32px;
}
.rtc-empty h3{font-size:18px;color:var(--rtc-t1);}
.rtc-empty p{font-size:13px;color:var(--rtc-t2);}

/* CHAT HEADER */
.rtc-chat-head{
  display:flex;align-items:center;gap:10px;padding:12px 15px;
  background:rgba(17,17,17,.95);border-bottom:1px solid var(--rtc-acc-bdr);
  backdrop-filter:blur(10px);flex-shrink:0;
}
.rtc-back-btn{background:none;border:none;color:var(--rtc-t2);font-size:18px;cursor:pointer;padding:4px 6px;display:none;}
.rtc-chat-head-name{font-size:14px;font-weight:600;color:var(--rtc-t1);letter-spacing:-.01em;}
.rtc-chat-head-status{font-size:11px;color:var(--rtc-t2);margin-top:2px;display:flex;align-items:center;gap:5px;flex-wrap:wrap;}
.rtc-green-dot{width:6px;height:6px;border-radius:50%;background:var(--rtc-green);box-shadow:0 0 5px var(--rtc-green);display:inline-block;animation:rtcPulse 2s infinite;}
@keyframes rtcPulse{0%,100%{opacity:1}50%{opacity:.4}}
.rtc-role-tag{color:var(--rtc-acc);font-size:10px;font-weight:600;letter-spacing:.04em;}

/* MESSAGES */
.rtc-messages{
  flex:1;overflow-y:auto;padding:14px 14px 8px;
  display:flex;flex-direction:column;gap:4px;
}
.rtc-messages::-webkit-scrollbar{width:3px;}
.rtc-messages::-webkit-scrollbar-thumb{background:rgba(201,168,76,.12);border-radius:99px;}

/* DATE SEP */
.rtc-date-sep{
  display:flex;align-items:center;gap:10px;
  margin:10px 0 4px;color:var(--rtc-t3);font-size:10.5px;
  letter-spacing:.06em;text-transform:uppercase;
}
.rtc-date-sep::before,.rtc-date-sep::after{content:'';flex:1;height:1px;background:var(--rtc-b0);}

/* MESSAGE GROUPS */
.rtc-group{display:flex;align-items:flex-end;gap:8px;margin-bottom:5px;animation:rtcMsgIn .25s var(--rtc-ease);}
.rtc-group--me{flex-direction:row-reverse;}
.rtc-group-body{display:flex;flex-direction:column;gap:2px;max-width:72%;}
.rtc-group--me .rtc-group-body{align-items:flex-end;}
.rtc-group-name{font-size:10px;color:var(--rtc-t3);margin-bottom:2px;padding:0 4px;letter-spacing:.04em;}
@keyframes rtcMsgIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}

/* BUBBLES */
.rtc-bubble{
  padding:9px 13px 6px;border-radius:14px;
  font-size:13px;line-height:1.55;word-break:break-word;
  display:flex;flex-direction:column;gap:4px;
}
.rtc-bubble--them{
  background:var(--rtc-surf);border:1px solid var(--rtc-b0);
  color:var(--rtc-t1);border-bottom-left-radius:4px;
}
.rtc-bubble--me{
  background:linear-gradient(135deg,#1a1200,#2d2000);
  border:1px solid rgba(201,168,76,.25);color:var(--rtc-t1);
  border-bottom-right-radius:4px;
}
.rtc-bubble--last.rtc-bubble--them{border-bottom-left-radius:14px;}
.rtc-bubble--last.rtc-bubble--me{border-bottom-right-radius:14px;}
.rtc-bubble-text{color:inherit;}
.rtc-bubble-meta{font-size:9.5px;color:var(--rtc-t3);align-self:flex-end;letter-spacing:.03em;line-height:1;}
.rtc-bubble--me .rtc-bubble-meta{color:rgba(201,168,76,.45);}

/* TYPING */
.rtc-msg{display:flex;align-items:flex-end;gap:8px;}
.rtc-msg--them{flex-direction:row;}
.rtc-typing{
  background:var(--rtc-surf);border:1px solid var(--rtc-b0);
  border-radius:14px 14px 14px 4px;padding:12px 16px;
  display:flex;align-items:center;gap:5px;
}
.rtc-tdot{width:7px;height:7px;border-radius:50%;background:var(--rtc-acc);display:inline-block;animation:rtcBounce 1.2s infinite;}
.rtc-tdot:nth-child(1){animation-delay:0s}.rtc-tdot:nth-child(2){animation-delay:.2s}.rtc-tdot:nth-child(3){animation-delay:.4s}
@keyframes rtcBounce{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-6px)}}

/* INPUT */
.rtc-input-area{
  display:flex;align-items:flex-end;gap:8px;padding:10px 12px;
  background:rgba(17,17,17,.95);border-top:1px solid var(--rtc-acc-bdr);
  backdrop-filter:blur(10px);flex-shrink:0;
}
.rtc-input{
  flex:1;background:var(--rtc-elev);border:1px solid var(--rtc-b0);
  border-radius:12px;padding:9px 13px;
  color:var(--rtc-t1);font-family:var(--rtc-font);font-size:13px;
  resize:none;max-height:100px;line-height:1.5;
  outline:none;transition:border-color .15s;
}
.rtc-input:focus{border-color:var(--rtc-acc-bdr);}
.rtc-input::placeholder{color:var(--rtc-t3);}
.rtc-send{
  width:40px;height:40px;border-radius:12px;
  background:linear-gradient(135deg,#9E7A30,#C9A84C);
  border:none;cursor:pointer;font-size:15px;color:#000;
  display:flex;align-items:center;justify-content:center;
  flex-shrink:0;transition:all .15s;
  box-shadow:0 4px 12px rgba(201,168,76,.28);
}
.rtc-send:hover:not(:disabled){background:linear-gradient(135deg,#C9A84C,#E8CB7D);transform:scale(1.05);}
.rtc-send:disabled{opacity:.35;cursor:not-allowed;transform:none;}

/* AVATAR */
.rtc-avatar-wrap{position:relative;flex-shrink:0;}
.rtc-avatar{border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-family:'DM Sans',monospace;letter-spacing:0;}
.rtc-online-dot{position:absolute;bottom:0;right:0;width:9px;height:9px;border-radius:50%;background:var(--rtc-green);border:1.5px solid var(--rtc-bg);box-shadow:0 0 4px var(--rtc-green);}

/* CENTER / SPINNER */
.rtc-center{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:28px 16px;gap:10px;color:var(--rtc-t2);font-size:12px;text-align:center;}
.rtc-spinner{width:24px;height:24px;border-radius:50%;border:2px solid rgba(201,168,76,.2);border-top-color:var(--rtc-acc);animation:rtcSpin .7s linear infinite;}
@keyframes rtcSpin{to{transform:rotate(360deg)}}

/* START BUTTON */
.rtc-start-btn{
  padding:7px 16px;border-radius:8px;
  background:var(--rtc-acc-bg);border:1px solid var(--rtc-acc-bdr);
  color:var(--rtc-acc);font-size:12px;font-weight:500;
  cursor:pointer;font-family:var(--rtc-font);transition:all .15s;
}
.rtc-start-btn:hover{background:rgba(201,168,76,.18);}

/* MODAL */
.rtc-overlay{
  position:fixed;inset:0;z-index:9995;background:rgba(0,0,0,.7);
  backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;
  animation:rtcFadeIn .15s ease;
}
@keyframes rtcFadeIn{from{opacity:0}to{opacity:1}}
.rtc-modal{
  background:var(--rtc-surf);border:1px solid var(--rtc-acc-bdr);
  border-radius:16px;width:380px;max-width:90vw;
  box-shadow:0 24px 60px rgba(0,0,0,.7);animation:rtcUp .2s var(--rtc-ease);
}
@keyframes rtcUp{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}
.rtc-modal-head{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--rtc-b0);}
.rtc-modal-head h3{font-size:15px;font-weight:600;color:var(--rtc-t1);}
.rtc-modal-close{background:none;border:1px solid var(--rtc-b0);border-radius:6px;color:var(--rtc-t2);cursor:pointer;width:26px;height:26px;font-size:13px;display:flex;align-items:center;justify-content:center;transition:all .12s;}
.rtc-modal-close:hover{background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.3);color:var(--rtc-red);}
.rtc-modal-sub{padding:10px 20px 6px;font-size:12px;color:var(--rtc-t2);}
.rtc-pick-list{padding:8px 12px 16px;display:flex;flex-direction:column;gap:4px;max-height:320px;overflow-y:auto;}
.rtc-pick-row{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:10px;cursor:pointer;transition:background .12s;border:1px solid transparent;}
.rtc-pick-row:hover{background:var(--rtc-acc-bg);border-color:var(--rtc-acc-bdr);}
.rtc-pick-info{flex:1;}
.rtc-pick-name{font-size:13.5px;font-weight:600;color:var(--rtc-t1);}
.rtc-pick-role{font-size:11px;color:var(--rtc-t2);margin-top:2px;}
.rtc-pick-arrow{color:var(--rtc-t3);font-size:14px;}

/* RESPONSIVE */
@media(max-width:640px){
  :root{--rtc-w:100vw;--rtc-h:100dvh;}
  .rtc-window--open{bottom:0;right:0;border-radius:0;}
  .rtc-fab{bottom:90px;right:16px;}
  .rtc-sidebar{width:100%;}
  .rtc-main{display:none;}
  .rtc-back-btn{display:flex!important;}
}
`;